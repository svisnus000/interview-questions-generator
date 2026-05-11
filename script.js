const API_KEY = '[Enter your own API Key]';

const form = document.getElementById('generator-form');
const jobTitleInput = document.getElementById('job-title');
const submitBtn = document.getElementById('submit-btn');
const resultsContainer = document.getElementById('results-container');
const questionsList = document.getElementById('questions-list');
const resetBtn = document.getElementById('reset-btn');
const generatorCard = document.querySelector('.generator-card');
const loadingContainer = document.getElementById('loading-container');
const loadingText = document.getElementById('loading-text');
const copyBtn = document.getElementById('copy-btn');
const errorAlert = document.getElementById('error-alert');
const errorMessage = document.getElementById('error-message');

const LOADING_MESSAGES = [
    'Crafting your questions...',
    'Analyzing role requirements...',
    'Sourcing expert insights...',
    'Polishing for professionalism...',
    'Tailoring to your career path...',
    'Synthesizing interview scenarios...',
    'Evaluating core competencies...'
];

let currentQuestions = [];
let loadingInterval;

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const jobTitle = jobTitleInput.value.trim();
    const selectedModel = document.querySelector('input[name="model"]:checked').value;

    if (!jobTitle) return;

    // Show loading state
    startLoading();

    try {
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${API_KEY}`;

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: `You are an expert technical recruiter. Your task is to generate 3 high-impact, professional interview questions for the following job title: "${jobTitle}".
                        
                        CRITICAL INSTRUCTION:
                        If "${jobTitle}" is random text, gibberish, or not a recognizable job role, you MUST respond with ONLY the word "INVALID_INPUT". Do not provide any questions or explanation.

                        If it IS a valid job role, provide exactly 3 questions focusing on:
                        1. Core competencies and strategic thinking.
                        2. Problem-solving in role-specific scenarios.
                        3. Cultural fit and leadership potential.

                        Requirements:
                        - Return only the numbered list.
                        - No introduction, conclusion, or conversational filler.`
                    }]
                }]
            })
        });

        const data = await response.json();

        if (data.error) {
            throw new Error(`${data.error.status}: ${data.error.message}`);
        }

        if (!data.candidates || data.candidates.length === 0) {
            // Check if it was blocked by safety filters
            const feedback = data.promptFeedback;
            if (feedback && feedback.blockReason) {
                throw new Error(`Content blocked by safety filters: ${feedback.blockReason}`);
            }
            throw new Error('No response from AI. Try a different role.');
        }

        const candidate = data.candidates[0];
        if (candidate.finishReason === 'SAFETY' || candidate.finishReason === 'RECITATION') {
            throw new Error(`AI refused to generate: ${candidate.finishReason}`);
        }

        const content = candidate.content.parts[0].text.trim();

        if (content.includes('INVALID_INPUT')) {
            showError('Please check your input and enter a valid job role.');
            return;
        }

        currentQuestions = parseQuestions(content);

        if (currentQuestions.length === 0) {
            throw new Error('Could not parse questions. The AI might have returned an unexpected format.');
        }

        displayResults(currentQuestions);
    } catch (error) {
        console.error('Detailed Error:', error);
        showError(`Error: ${error.message}`);
    } finally {
        stopLoading();
    }
});

function startLoading() {
    loadingContainer.classList.remove('hidden');
    let index = 0;
    loadingText.innerText = LOADING_MESSAGES[0];

    loadingInterval = setInterval(() => {
        index = (index + 1) % LOADING_MESSAGES.length;
        loadingText.innerText = LOADING_MESSAGES[index];
    }, 2000);
}

function stopLoading() {
    loadingContainer.classList.add('hidden');
    clearInterval(loadingInterval);
}

function parseQuestions(text) {
    return text.split('\n')
        .filter(line => line.trim().match(/^\d+\./))
        .map(line => line.replace(/^\d+\.\s*/, '').trim())
        .slice(0, 3);
}

function displayResults(questions) {
    questionsList.innerHTML = '';

    questions.forEach((q, index) => {
        const card = document.createElement('div');
        card.className = 'question-card';
        card.innerHTML = `
            <span class="question-num">Question ${index + 1}</span>
            <p class="question-text">${q}</p>
        `;
        questionsList.appendChild(card);
    });

    generatorCard.classList.add('hidden');
    resultsContainer.classList.remove('hidden');
}

function showError(msg) {
    errorMessage.innerText = msg;
    errorAlert.classList.remove('hidden');
    // Auto-hide after 5 seconds
    setTimeout(() => {
        errorAlert.classList.add('hidden');
    }, 5000);
}

// Clear error when user starts typing
jobTitleInput.addEventListener('input', () => {
    errorAlert.classList.add('hidden');
});

copyBtn.addEventListener('click', async () => {
    const textToCopy = currentQuestions.map((q, i) => `${i + 1}. ${q}`).join('\n\n');
    try {
        await navigator.clipboard.writeText(textToCopy);

        const originalText = copyBtn.innerHTML;
        copyBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
            <span>Copied!</span>
        `;
        copyBtn.classList.add('success');

        setTimeout(() => {
            copyBtn.innerHTML = originalText;
            copyBtn.classList.remove('success');
        }, 2000);
    } catch (err) {
        console.error('Failed to copy: ', err);
    }
});

resetBtn.addEventListener('click', () => {
    resultsContainer.classList.add('hidden');
    generatorCard.classList.remove('hidden');
    jobTitleInput.value = '';
    jobTitleInput.focus();
});
