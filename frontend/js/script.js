document.addEventListener('DOMContentLoaded', () => {
    const modulesContainer = document.getElementById('modules-container');
    const totalScoreEl = document.getElementById('total-score');
    const showCorrectAnswersBtn = document.getElementById('show-correct-answers-btn');

    let modulesData = []; // This will hold the data for all modules
    let userAnswers = {}; // This will store user's answers

    // Function to fetch modules data from the backend
    async function fetchModules() {
        try {
            const response = await fetch('backend/mock-questions.json');
            modulesData = await response.json();
            renderModules();
        } catch (error) {
            console.error('Error fetching modules:', error);
            modulesContainer.innerHTML = '<p>Error loading questions. Please try again later.</p>';
        }
    }

    // Function to render all modules
    function renderModules() {
        modulesContainer.innerHTML = '';
        modulesData.forEach((module, index) => {
            const moduleEl = document.createElement('div');
            moduleEl.classList.add('module');
            moduleEl.dataset.moduleId = module.id;

            moduleEl.innerHTML = `
                <div class="module-header">
                    <h2 class="module-title">${index + 1}. ${module.title}</h2>
                    <div class="module-status"></div>
                </div>
                <div class="module-content">
                    <!-- Content for each module will be rendered here -->
                </div>
            `;

            const moduleContentEl = moduleEl.querySelector('.module-content');
            renderModuleContent(module, moduleContentEl);

            modulesContainer.appendChild(moduleEl);
        });
    }

    // Function to render the content of a single module based on its type
    function renderModuleContent(module, contentEl) {
        switch (module.type) {
            case 'gap-filling':
            case 'right-form-of-verbs':
            case 'tag-questions':
            case 'suffixes-prefixes':
            case 'prepositions':
            case 'connectors':
                renderFillInTheBlanksModule(module, contentEl);
                break;
            case 'substitution-table':
                renderSubstitutionTableModule(module, contentEl);
                break;
            case 'changing-sentences':
                renderChangingSentencesModule(module, contentEl);
                break;
            // Add cases for other module types
            default:
                contentEl.innerHTML = '<p>This module type is not supported yet.</p>';
        }
    }

    function renderFillInTheBlanksModule(module, contentEl) {
        const { clues, paragraph } = module.data;

        // Create clues container
        const cluesContainer = document.createElement('div');
        cluesContainer.classList.add('clues-container');
        clues.forEach(clue => {
            const clueEl = document.createElement('span');
            clueEl.classList.add('clue');
            clueEl.textContent = clue;
            cluesContainer.appendChild(clueEl);
        });

        // Create paragraph with input fields
        const paragraphEl = document.createElement('p');
        paragraphEl.innerHTML = paragraph.replace(/\(([^)]+)\)/g, (match, g1) => {
            return `<input type="text" class="gap-input" data-answer-id="${g1}" placeholder="${g1}">`;
        });

        contentEl.appendChild(cluesContainer);
        contentEl.appendChild(paragraphEl);

        // Add event listener for input changes
        contentEl.addEventListener('input', (event) => {
            if (event.target.classList.contains('gap-input')) {
                checkFillInTheBlanksAnswers(module, contentEl);
            }
        });
    }

    function checkFillInTheBlanksAnswers(module, contentEl) {
        const inputs = contentEl.querySelectorAll('.gap-input');
        let allCorrect = true;
        inputs.forEach((input, index) => {
            const userAnswer = input.value.trim().toLowerCase();
            const correctAnswer = module.data.answers[index].toLowerCase();
            if (userAnswer === '') {
                input.classList.remove('correct', 'incorrect');
                allCorrect = false;
            } else if (userAnswer === correctAnswer) {
                input.classList.add('correct');
                input.classList.remove('incorrect');
            } else {
                input.classList.add('incorrect');
                input.classList.remove('correct');
                allCorrect = false;
            }
        });

        updateModuleStatus(module.id, allCorrect);
        checkMistakeCountAndToggleButton();
    }

    function updateModuleStatus(moduleId, isCorrect) {
        const moduleEl = document.querySelector(`.module[data-module-id='${moduleId}']`);
        if (moduleEl) {
            const statusEl = moduleEl.querySelector('.module-status');
            if (isCorrect) {
                statusEl.classList.add('correct');
                statusEl.classList.remove('incorrect');
            } else {
                statusEl.classList.add('incorrect');
                statusEl.classList.remove('correct');
            }
        }
        updateTotalScore();
    }

    function renderSubstitutionTableModule(module, contentEl) {
        const { columns } = module.data;
        contentEl.innerHTML = `
            <div class="substitution-table">
                ${columns.map((col, colIndex) => `
                    <div class="st-column" data-col-index="${colIndex}">
                        ${col.map((item, itemIndex) => `
                            <div class="st-item" data-item-index="${itemIndex}">${item}</div>
                        `).join('')}
                    </div>
                `).join('')}
            </div>
            <div class="st-answers"></div>
        `;

        let selectedParts = [];
        const tableEl = contentEl.querySelector('.substitution-table');

        tableEl.addEventListener('click', (event) => {
            if (event.target.classList.contains('st-item')) {
                const item = event.target;
                const colIndex = item.parentElement.dataset.colIndex;

                // Deselect if another item in the same column is clicked
                const currentlySelected = item.parentElement.querySelector('.selected');
                if (currentlySelected) {
                    currentlySelected.classList.remove('selected');
                }

                item.classList.add('selected');
                selectedParts[colIndex] = item.textContent;

                // If all parts are selected, form the sentence
                if (selectedParts.length === columns.length && selectedParts.every(p => p)) {
                    const sentence = selectedParts.join(' ');
                    const answersEl = contentEl.querySelector('.st-answers');
                    const sentenceEl = document.createElement('div');
                    sentenceEl.textContent = sentence;
                    answersEl.appendChild(sentenceEl);

                    // Clear selection
                    selectedParts = [];
                    tableEl.querySelectorAll('.selected').forEach(el => el.classList.remove('selected'));

                    checkSubstitutionTableAnswers(module, contentEl);
                }
            }
        });
    }

    function checkSubstitutionTableAnswers(module, contentEl) {
        const answersEl = contentEl.querySelector('.st-answers');
        const userAnswers = Array.from(answersEl.children).map(el => el.textContent);
        const correctAnswers = module.data.answers;

        let correctCount = 0;
        userAnswers.forEach((userAnswer, index) => {
            if (correctAnswers.includes(userAnswer)) {
                answersEl.children[index].classList.add('correct');
                correctCount++;
            } else {
                answersEl.children[index].classList.add('incorrect');
            }
        });

        const allCorrect = correctCount === correctAnswers.length;
        updateModuleStatus(module.id, allCorrect);
        checkMistakeCountAndToggleButton();
    }

    function renderChangingSentencesModule(module, contentEl) {
        const { questions } = module.data;
        contentEl.innerHTML = `
            <div class="changing-sentences-container">
                ${questions.map((q, index) => `
                    <div class="cs-question">
                        <p><strong>${String.fromCharCode(97 + index)})</strong> ${q.sentence} <em>${q.instruction}</em></p>
                        <input type="text" class="cs-input" data-question-index="${index}" placeholder="Your answer...">
                    </div>
                `).join('')}
            </div>
        `;

        contentEl.addEventListener('input', (event) => {
            if (event.target.classList.contains('cs-input')) {
                checkChangingSentencesAnswers(module, contentEl);
            }
        });
    }

    function checkChangingSentencesAnswers(module, contentEl) {
        const inputs = contentEl.querySelectorAll('.cs-input');
        let allCorrect = true;
        inputs.forEach(input => {
            const questionIndex = input.dataset.questionIndex;
            const userAnswer = input.value.trim().toLowerCase();
            const correctAnswer = module.data.questions[questionIndex].answer.trim().toLowerCase();

            if (userAnswer === '') {
                input.classList.remove('correct', 'incorrect');
                allCorrect = false;
            } else if (userAnswer === correctAnswer) {
                input.classList.add('correct');
                input.classList.remove('incorrect');
            } else {
                input.classList.add('incorrect');
                input.classList.remove('correct');
                allCorrect = false;
            }
        });

        updateModuleStatus(module.id, allCorrect);
        checkMistakeCountAndToggleButton();
    }

    function checkMistakeCountAndToggleButton() {
        const incorrectInputs = document.querySelectorAll('.incorrect');
        const mistakeCount = incorrectInputs.length;

        if (mistakeCount > 0 && mistakeCount <= 2) {
            showCorrectAnswersBtn.style.display = 'block';
        } else {
            showCorrectAnswersBtn.style.display = 'none';
        }
    }

    function updateTotalScore() {
        const moduleElements = document.querySelectorAll('.module');
        const allModulesCorrect = Array.from(moduleElements).every(moduleEl => {
            const statusEl = moduleEl.querySelector('.module-status');
            return statusEl.classList.contains('correct');
        });

        const scoreContainer = document.querySelector('.score-container');
        if (allModulesCorrect && modulesData.length > 0) {
            totalScoreEl.textContent = '55';
            scoreContainer.style.visibility = 'visible';
        } else {
            scoreContainer.style.visibility = 'hidden';
        }
    }

    // Event listeners
    showCorrectAnswersBtn.addEventListener('click', () => {
        const incorrectInputs = document.querySelectorAll('.incorrect');
        incorrectInputs.forEach(input => {
            // Prevent showing answer multiple times
            if (input.nextElementSibling && input.nextElementSibling.classList.contains('correct-answer-text')) {
                return;
            }

            const moduleEl = input.closest('.module');
            const moduleId = moduleEl.dataset.moduleId;
            const module = modulesData.find(m => m.id == moduleId);

            let correctAnswer;
            if (module.type === 'changing-sentences') {
                const questionIndex = input.dataset.questionIndex;
                correctAnswer = module.data.questions[questionIndex].answer;
            } else { // For all fill-in-the-blanks types
                const inputIndex = Array.from(moduleEl.querySelectorAll('.gap-input')).indexOf(input);
                correctAnswer = module.data.answers[inputIndex];
            }

            if (correctAnswer) {
                const correctAnswerEl = document.createElement('span');
                correctAnswerEl.classList.add('correct-answer-text');
                correctAnswerEl.textContent = `Correct answer: ${correctAnswer}`;
                input.parentNode.insertBefore(correctAnswerEl, input.nextSibling);
            }
        });
    });

    // Initial fetch
    fetchModules();
});
