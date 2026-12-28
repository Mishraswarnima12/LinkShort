
const express = require("express");
const crypto = require("crypto");
const pool = require("./db");

const app = express();
const PORT = 3000;

app.use(express.json());

// Welcome route
app.get("/", (req, res) => {
    res.send("Welcome to ZipLink API!");
});

// Health check API
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "ZipLink API is working perfectly!"
    });
});

// API to shorten a URL
app.post("/api/shorten", async (req, res) => {
    try {
        const originalUrl = req.body?.originalUrl;

        // Check whether URL was provided
        if (typeof originalUrl !== "string" || !originalUrl.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide a URL"
            });
        }

        // Validate URL format
        let parsedUrl;

        try {
            parsedUrl = new URL(originalUrl.trim());
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: "Invalid URL format"
            });
        }

        // Allow only HTTP and HTTPS
        if (
            parsedUrl.protocol !== "http:" &&
            parsedUrl.protocol !== "https:"
        ) {
            return res.status(400).json({
                success: false,
                message: "Only HTTP and HTTPS URLs are allowed"
            });
        }

        // Generate a unique short code
        const shortCode = crypto.randomBytes(4).toString("hex");

        // Store URL in PostgreSQL
        const result = await pool.query(
            `INSERT INTO urls (original_url, short_code)
             VALUES ($1, $2)
             RETURNING *`,
            [parsedUrl.toString(), shortCode]
        );

        const newUrl = result.rows[0];

        // Send response
        res.status(201).json({
            success: true,
            message: "URL shortened successfully!",
            data: {
                originalUrl: newUrl.original_url,
                shortUrl: `http://localhost:${PORT}/${newUrl.short_code}`,
                shortCode: newUrl.short_code,
                clicks: newUrl.clicks
            }
        });

    } catch (error) {
        console.error("Error shortening URL:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error while shortening URL"
        });
    }
});

// API to get URL statistics
app.get("/api/stats/:shortCode", async (req, res) => {
    try {
        const shortCode = req.params.shortCode;

        // Find URL in PostgreSQL
        const result = await pool.query(
            "SELECT * FROM urls WHERE short_code = $1",
            [shortCode]
        );

        // Check whether URL exists
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Short URL not found!"
            });
        }

        const urlData = result.rows[0];

        // Return URL analytics
        res.json({
            success: true,
            data: {
                originalUrl: urlData.original_url,
                shortCode: urlData.short_code,
                totalClicks: urlData.clicks,
                createdAt: urlData.created_at
            }
        });

    } catch (error) {
        console.error("Error fetching statistics:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error while fetching statistics"
        });
    }
});

// API to redirect to original URL
app.get("/:shortCode", async (req, res) => {
    try {
        const shortCode = req.params.shortCode;

        // Find and update click count in PostgreSQL
        const result = await pool.query(
            `UPDATE urls
             SET clicks = clicks + 1
             WHERE short_code = $1
             RETURNING original_url`,
            [shortCode]
        );

        // Check whether short code exists
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Short URL not found!"
            });
        }

        // Redirect to original website
        res.redirect(302, result.rows[0].original_url);

    } catch (error) {
        console.error("Error redirecting URL:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error while redirecting URL"
        });
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`ZipLink server is running at http://localhost:${PORT}`);
});
