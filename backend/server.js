const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files from the frontend directory
app.use(express.static(path.join(__dirname, '../frontend')));

const { generateQuestions } = require('./gemini');

// API endpoint to get questions
app.get('/api/questions', async (req, res) => {
    try {
        const questions = await generateQuestions();
        res.json(questions);
    } catch (error) {
        res.status(500).json({ error: 'Failed to generate questions.' });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
