
const express = require("express");

const app = express();
const crypto = require("crypto");
const PORT = 3000;
// Temporary storage for shortened URLs
const urlDatabase = [];
app.use(express.json());
// First route of our ZipLink backend
app.get("/", (req, res) => {
    res.send("Welcome to ZipLink API!");
});
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "ZipLink API is working perfectly!"
    });
});

app.post("/api/shorten", (req, res) => {

    const originalUrl = req.body.originalUrl;

    
// Check whether URL was provided
if (!originalUrl) {
    return res.status(400).json({
        success: false,
        message: "Please provide a URL"
    });
}

// Validate URL format
let parsedUrl;

try {
    parsedUrl = new URL(originalUrl);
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

    // Generate a short code
  let shortCode;

do {
    shortCode = crypto.randomBytes(4).toString("hex");
} while (
    urlDatabase.some((item) => item.shortCode === shortCode)
);

    // Store URL details
    const newUrl = {
        originalUrl: originalUrl,
        shortCode: shortCode,
        clicks: 0
    };

    urlDatabase.push(newUrl);

    // Send response
    res.status(201).json({
        success: true,
        message: "URL shortened successfully!",
        data: {
            originalUrl: originalUrl,
            shortUrl: `http://localhost:3000/${shortCode}`,
            shortCode: shortCode,
            clicks: 0
        }
    });
});

app.get("/api/stats/:shortCode", (req, res) => {

    // Get short code from request
    const shortCode = req.params.shortCode;

    // Find URL in our temporary database
    const urlData = urlDatabase.find(
        (item) => item.shortCode === shortCode
    );

    // Check whether URL exists
    if (!urlData) {
        return res.status(404).json({
            success: false,
            message: "Short URL not found!"
        });
    }

    // Return URL analytics
    res.json({
        success: true,
        data: {
            originalUrl: urlData.originalUrl,
            shortCode: urlData.shortCode,
            totalClicks: urlData.clicks
        }
    });
});

app.get("/:shortCode", (req, res) => {

    // Get short code from the URL
    const shortCode = req.params.shortCode;

    // Find the original URL
    const urlData = urlDatabase.find(
        (item) => item.shortCode === shortCode
    );

    // Check whether short code exists
    if (!urlData) {
        return res.status(404).json({
            success: false,
            message: "Short URL not found!"
        });
    }

    // Increase click count
    urlData.clicks++;

    // Redirect to original website
    res.redirect(urlData.originalUrl);
});

// Start the server
app.listen(PORT, () => {
    console.log(`ZipLink server is running at http://localhost:${PORT}`);
});
