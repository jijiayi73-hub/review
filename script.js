document.addEventListener('DOMContentLoaded', () => {
    // Login Elements
    const loginContainer = document.getElementById('login-container');
    const usernameInput = document.getElementById('username-input');
    const loginBtn = document.getElementById('login-btn');
    const userInfo = document.getElementById('user-info');
    const currentUsernameSpan = document.getElementById('current-username');
    const logoutBtn = document.getElementById('logout-btn');
    const mainControls = document.getElementById('main-controls');

    // Exam Elements
    const examSelect = document.getElementById('exam-select');
    const loadBtn = document.getElementById('load-exam');
    const examContainer = document.getElementById('exam-container');
    const mcqContainer = document.getElementById('mcq-questions');
    const saqContainer = document.getElementById('saq-questions');
    const essayContainer = document.getElementById('essay-questions');
    const submitBtn = document.getElementById('submit-exam');
    const viewMistakesBtn = document.getElementById('view-mistakes');
    const mistakeContainer = document.getElementById('mistake-container');
    const mistakeList = document.getElementById('mistake-list');
    const backToExamBtn = document.getElementById('back-to-exam');

    let examData = questionsData;
    let currentExam = null;
    let currentExamIndex = 0;
    let currentUser = null;
    let mistakes = [];

    // Check for saved user
    const savedUser = localStorage.getItem('maogai_current_user');
    if (savedUser) {
        login(savedUser);
    }

    loginBtn.addEventListener('click', () => {
        const username = usernameInput.value.trim();
        if (username) {
            login(username);
        } else {
            alert('请输入用户名');
        }
    });

    logoutBtn.addEventListener('click', () => {
        logout();
    });

    function login(username) {
        currentUser = username;
        localStorage.setItem('maogai_current_user', username);
        currentUsernameSpan.textContent = username;
        
        // Load user's mistakes
        mistakes = JSON.parse(localStorage.getItem(`maogai_mistakes_${currentUser}`)) || [];

        // UI Updates
        loginContainer.classList.add('hidden');
        userInfo.classList.remove('hidden');
        mainControls.classList.remove('hidden');
    }

    function logout() {
        currentUser = null;
        localStorage.removeItem('maogai_current_user');
        mistakes = [];
        
        // UI Updates
        loginContainer.classList.remove('hidden');
        userInfo.classList.add('hidden');
        mainControls.classList.add('hidden');
        examContainer.classList.add('hidden');
        mistakeContainer.classList.add('hidden');
        usernameInput.value = '';
    }

    loadBtn.addEventListener('click', () => {
        const examIndex = examSelect.value;
        currentExamIndex = examIndex;
        if (examData.length > 0) {
            currentExam = examData[examIndex];
            renderExam(currentExam);
            examContainer.classList.remove('hidden');
            mistakeContainer.classList.add('hidden');
            submitBtn.textContent = '提交试卷 / 查看答案';
            submitBtn.disabled = false;
        } else {
            alert('试题数据尚未加载，请稍后再试。');
        }
    });

    viewMistakesBtn.addEventListener('click', () => {
        renderMistakes();
        examContainer.classList.add('hidden');
        mistakeContainer.classList.remove('hidden');
    });

    backToExamBtn.addEventListener('click', () => {
        mistakeContainer.classList.add('hidden');
        if (currentExam) {
            examContainer.classList.remove('hidden');
        }
    });

    submitBtn.addEventListener('click', () => {
        showAnswers();
        submitBtn.textContent = '已显示答案';
        submitBtn.disabled = true;
    });

    function saveMistake(examIdx, type, qId) {
        if (!currentUser) return;
        const mistakeId = `${examIdx}_${type}_${qId}`;
        if (!mistakes.includes(mistakeId)) {
            mistakes.push(mistakeId);
            localStorage.setItem(`maogai_mistakes_${currentUser}`, JSON.stringify(mistakes));
        }
    }

    function removeMistake(mistakeId) {
        if (!currentUser) return;
        mistakes = mistakes.filter(id => id !== mistakeId);
        localStorage.setItem(`maogai_mistakes_${currentUser}`, JSON.stringify(mistakes));
        renderMistakes();
    }

    function renderMistakes() {
        mistakeList.innerHTML = '';
        if (mistakes.length === 0) {
            mistakeList.innerHTML = '<p>错题本是空的，真棒！</p>';
            return;
        }

        mistakes.forEach(mistakeId => {
            const [examIdx, type, qId] = mistakeId.split('_');
            const exam = examData[examIdx];
            if (!exam) return;

            let question = null;
            if (type === 'mcq') {
                question = exam.questions.mcq.find(q => q.id == qId);
            } else if (type === 'saq') {
                question = exam.questions.saq.find(q => q.id == qId);
            } else if (type === 'essay') {
                question = exam.questions.essay.find(q => q.id == qId);
            }

            if (question) {
                const qBlock = document.createElement('div');
                qBlock.className = 'question-block';
                qBlock.style.borderLeft = '5px solid #e74c3c';
                
                let contentHtml = `<div class="question-text">【${exam.name}】${question.question}</div>`;
                
                if (type === 'mcq') {
                    contentHtml += `<div class="options">`;
                    question.options.forEach(opt => {
                        const isCorrect = opt.startsWith(question.answer);
                        const style = isCorrect ? 'color: #27ae60; font-weight: bold;' : '';
                        contentHtml += `<div style="${style}">${opt}</div>`;
                    });
                    contentHtml += `</div>`;
                }

                contentHtml += `
                    <div class="answer-area visible">
                        <div class="correct-answer">参考答案：${question.answer}</div>
                        <div class="explanation"><strong>解析：</strong>${question.explanation}</div>
                    </div>
                    <button class="remove-mistake-btn" style="background-color: #95a5a6; margin-top: 10px; font-size: 14px; padding: 5px 10px; border: none; color: white; border-radius: 4px; cursor: pointer;">移出错题本</button>
                `;

                qBlock.innerHTML = contentHtml;
                
                qBlock.querySelector('.remove-mistake-btn').addEventListener('click', () => {
                    removeMistake(mistakeId);
                });

                mistakeList.appendChild(qBlock);
            }
        });
    }

    function renderExam(exam) {
        // Clear previous content
        mcqContainer.innerHTML = '';
        saqContainer.innerHTML = '';
        essayContainer.innerHTML = '';

        // Render MCQs
        exam.questions.mcq.forEach((q, index) => {
            const qBlock = document.createElement('div');
            qBlock.className = 'question-block mcq-block';
            qBlock.dataset.id = q.id;
            qBlock.dataset.correct = q.answer;

            let optionsHtml = '';
            q.options.forEach(opt => {
                const optValue = opt.charAt(0); // 'A', 'B', etc.
                optionsHtml += `
                    <label>
                        <input type="radio" name="mcq_${q.id}" value="${optValue}">
                        ${opt}
                    </label>
                `;
            });

            qBlock.innerHTML = `
                <div class="question-text">${index + 1}. ${q.question}</div>
                <div class="options">${optionsHtml}</div>
                <div class="answer-area">
                    <div class="correct-answer">正确答案：${q.answer}</div>
                    <div class="explanation"><strong>解析：</strong>${q.explanation}</div>
                </div>
            `;
            mcqContainer.appendChild(qBlock);
        });

        // Render SAQs
        exam.questions.saq.forEach((q, index) => {
            const qBlock = document.createElement('div');
            qBlock.className = 'question-block saq-block';
            
            qBlock.innerHTML = `
                <div class="question-text">${index + 1}. ${q.question}</div>
                <textarea placeholder="在此输入你的答案..."></textarea>
                <div class="answer-area">
                    <div class="correct-answer">参考答案：</div>
                    <div style="white-space: pre-wrap;">${q.answer}</div>
                    <div class="explanation"><strong>解析：</strong>${q.explanation}</div>
                    <button class="add-mistake-btn" data-type="saq" data-id="${q.id}" style="margin-top: 10px; padding: 5px 10px; background-color: #e67e22; color: white; border: none; border-radius: 4px; cursor: pointer;">加入错题本</button>
                </div>
            `;
            saqContainer.appendChild(qBlock);
        });

        // Render Essays
        exam.questions.essay.forEach((q, index) => {
            const qBlock = document.createElement('div');
            qBlock.className = 'question-block essay-block';
            
            qBlock.innerHTML = `
                <div class="question-text">${index + 1}. ${q.question}</div>
                <textarea placeholder="在此输入你的论述..."></textarea>
                <div class="answer-area">
                    <div class="correct-answer">参考答案要点：</div>
                    <div style="white-space: pre-wrap;">${q.answer}</div>
                    <div class="explanation"><strong>解析：</strong>${q.explanation}</div>
                    <button class="add-mistake-btn" data-type="essay" data-id="${q.id}" style="margin-top: 10px; padding: 5px 10px; background-color: #e67e22; color: white; border: none; border-radius: 4px; cursor: pointer;">加入错题本</button>
                </div>
            `;
            essayContainer.appendChild(qBlock);
        });

        // Add event listeners for manual mistake adding
        document.querySelectorAll('.add-mistake-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const type = e.target.dataset.type;
                const id = e.target.dataset.id;
                saveMistake(currentExamIndex, type, id);
                e.target.textContent = '已加入错题本';
                e.target.disabled = true;
                e.target.style.backgroundColor = '#95a5a6';
            });
        });
    }

    function showAnswers() {
        // Show all answer areas
        const answerAreas = document.querySelectorAll('.answer-area');
        answerAreas.forEach(area => area.classList.add('visible'));

        // Check MCQs
        const mcqBlocks = document.querySelectorAll('.mcq-block');
        let score = 0;
        mcqBlocks.forEach(block => {
            const qId = block.dataset.id;
            const correct = block.dataset.correct;
            const selected = block.querySelector('input[type="radio"]:checked');
            const options = block.querySelectorAll('label');

            // Reset styles
            options.forEach(opt => {
                opt.classList.remove('user-answer-correct', 'user-answer-wrong');
                opt.style.color = '';
                opt.style.fontWeight = '';
            });

            // Highlight correct answer
            options.forEach(opt => {
                if (opt.innerText.startsWith(correct)) {
                    opt.style.color = '#27ae60';
                    opt.style.fontWeight = 'bold';
                }
            });

            if (selected) {
                if (selected.value === correct) {
                    score++;
                    selected.parentElement.classList.add('user-answer-correct');
                } else {
                    selected.parentElement.classList.add('user-answer-wrong');
                    // Auto-save wrong MCQ to mistakes
                    saveMistake(currentExamIndex, 'mcq', qId);
                }
            } else {
                // Unanswered is also wrong
                saveMistake(currentExamIndex, 'mcq', qId);
            }
        });

        alert(`选择题得分：${score} / 20\n\n错题已自动加入错题本，简答题和论述题请自行核对并点击“加入错题本”按钮。`);
    }
});