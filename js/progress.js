/**
 * Progress Tracking System for VbuildU
 * Handles completion tracking, progress calculations, and data persistence
 */

class ProgressManager {
    constructor() {
        this.progressData = {
            python: { courses: {}, pdfs: {}, videos: {} },
            java: { courses: {}, pdfs: {}, videos: {} },
            c: { courses: {}, pdfs: {}, videos: {} }
        };
        
        this.subjectResources = {
            python: {
                courses: [
                    { id: 'python-course-1', title: 'Python Fundamentals', url: 'https://www.codecademy.com/learn/learn-python-3' },
                    { id: 'python-course-2', title: 'Python for Beginners', url: 'https://www.python.org/about/gettingstarted/' },
                    { id: 'python-course-3', title: 'Learn Python the Hard Way', url: 'https://learnpythonthehardway.org/' },
                    { id: 'python-course-4', title: 'Python.org Tutorial', url: 'https://docs.python.org/3/tutorial/' }
                ],
                pdfs: [
                    { id: 'python-pdf-1', title: 'Python Cheat Sheet', url: '#', description: 'Quick reference for Python syntax' },
                    { id: 'python-pdf-2', title: 'Python Best Practices', url: '#', description: 'Coding standards and conventions' },
                    { id: 'python-pdf-3', title: 'Data Structures in Python', url: '#', description: 'Comprehensive guide to Python data structures' },
                    { id: 'python-pdf-4', title: 'Python OOP Guide', url: '#', description: 'Object-oriented programming concepts' }
                ],
                videos: [
                    { id: 'python-video-1', title: 'Python Tutorial for Beginners', url: 'https://www.youtube.com/watch?v=_uQrJ0TkZlc', thumbnail: 'https://img.youtube.com/vi/_uQrJ0TkZlc/mqdefault.jpg' },
                    { id: 'python-video-2', title: 'Python Full Course', url: 'https://www.youtube.com/watch?v=XKHEtdqhLK8', thumbnail: 'https://img.youtube.com/vi/XKHEtdqhLK8/mqdefault.jpg' },
                    { id: 'python-video-3', title: 'Python Projects for Beginners', url: 'https://www.youtube.com/watch?v=8ext9G7xspg', thumbnail: 'https://img.youtube.com/vi/8ext9G7xspg/mqdefault.jpg' }
                ]
            },
            java: {
                courses: [
                    { id: 'java-course-1', title: 'Java Programming Basics', url: 'https://www.codecademy.com/learn/learn-java' },
                    { id: 'java-course-2', title: 'Oracle Java Tutorial', url: 'https://docs.oracle.com/javase/tutorial/' },
                    { id: 'java-course-3', title: 'Java for Complete Beginners', url: 'https://courses.caveofprogramming.com/' },
                    { id: 'java-course-4', title: 'Learn Java Online', url: 'https://learnjavaonline.org/' }
                ],
                pdfs: [
                    { id: 'java-pdf-1', title: 'Java Syntax Guide', url: '#', description: 'Complete Java syntax reference' },
                    { id: 'java-pdf-2', title: 'Java OOP Concepts', url: '#', description: 'Object-oriented programming in Java' },
                    { id: 'java-pdf-3', title: 'Java Collections Framework', url: '#', description: 'Working with Java collections' },
                    { id: 'java-pdf-4', title: 'Java Design Patterns', url: '#', description: 'Common design patterns in Java' }
                ],
                videos: [
                    { id: 'java-video-1', title: 'Java Tutorial for Beginners', url: 'https://www.youtube.com/watch?v=eIrMbAQSU34', thumbnail: 'https://img.youtube.com/vi/eIrMbAQSU34/mqdefault.jpg' },
                    { id: 'java-video-2', title: 'Java Full Course', url: 'https://www.youtube.com/watch?v=xk4_1vDrzzo', thumbnail: 'https://img.youtube.com/vi/xk4_1vDrzzo/mqdefault.jpg' },
                    { id: 'java-video-3', title: 'Java Programming', url: 'https://www.youtube.com/watch?v=A74TOX803D0', thumbnail: 'https://img.youtube.com/vi/A74TOX803D0/mqdefault.jpg' }
                ]
            },
            c: {
                courses: [
                    { id: 'c-course-1', title: 'C Programming Tutorial', url: 'https://www.learn-c.org/' },
                    { id: 'c-course-2', title: 'C Programming at Tutorialspoint', url: 'https://www.tutorialspoint.com/cprogramming/' },
                    { id: 'c-course-3', title: 'Learn C Programming', url: 'https://www.programiz.com/c-programming' },
                    { id: 'c-course-4', title: 'C Programming Course', url: 'https://www.codecademy.com/learn/c' }
                ],
                pdfs: [
                    { id: 'c-pdf-1', title: 'C Programming Basics', url: '#', description: 'Introduction to C programming' },
                    { id: 'c-pdf-2', title: 'C Pointers Guide', url: '#', description: 'Understanding pointers in C' },
                    { id: 'c-pdf-3', title: 'C Memory Management', url: '#', description: 'Dynamic memory allocation in C' },
                    { id: 'c-pdf-4', title: 'C Standard Library', url: '#', description: 'Reference for C standard functions' }
                ],
                videos: [
                    { id: 'c-video-1', title: 'C Programming Tutorial', url: 'https://www.youtube.com/watch?v=KJgsSFOSQv0', thumbnail: 'https://img.youtube.com/vi/KJgsSFOSQv0/mqdefault.jpg' },
                    { id: 'c-video-2', title: 'C Programming Full Course', url: 'https://www.youtube.com/watch?v=87SH2Cn0s9A', thumbnail: 'https://img.youtube.com/vi/87SH2Cn0s9A/mqdefault.jpg' },
                    { id: 'c-video-3', title: 'C Programming for Beginners', url: 'https://www.youtube.com/watch?v=ssJY5MDLjlo', thumbnail: 'https://img.youtube.com/vi/ssJY5MDLjlo/mqdefault.jpg' }
                ]
            }
        };
        
        this.init();
    }

    init() {
        this.loadProgress();
        this.bindEvents();
    }

    /**
     * Load progress data from localStorage
     */
    loadProgress() {
        const username = localStorage.getItem('vbuildu_user');
        if (!username) return; // no user logged in

        const savedProgress = localStorage.getItem(`vbuildu_progress_${username}`);
        if (savedProgress) {
            this.progressData = JSON.parse(savedProgress);
        }
    }

    /**
     * Save progress data to localStorage
     */
    saveProgress() {
        const username = localStorage.getItem('vbuildu_user');
        if (!username) return; // no user logged in

        localStorage.setItem(
            `vbuildu_progress_${username}`,
            JSON.stringify(this.progressData)
        );
    }

    markAsDone(itemId) {
        this.progressData[itemId] = true;
        this.saveProgress();
    }

    isDone(itemId) {
        return !!this.progressData[itemId];
    }


    /**
     * Bind event listeners for mark as done buttons
     */
    bindEvents() {
        document.addEventListener('click', (event) => {
            if (event.target.classList.contains('mark-done-btn')) {
                this.handleMarkAsDone(event.target);
            }
        });
    }

    /**
     * Handle mark as done button clicks
     */
    handleMarkAsDone(button) {
        const itemType = button.dataset.type; // course, pdf, video
        const itemId = button.dataset.id;
        const subject = button.dataset.subject;

        if (!itemType || !itemId || !subject) {
            console.error('Missing required data attributes for mark as done button');
            return;
        }

        // Toggle completion status
        if (!this.progressData[subject]) {
            this.progressData[subject] = { courses: {}, pdfs: {}, videos: {} };
        }

        if (!this.progressData[subject][itemType]) {
            this.progressData[subject][itemType] = {};
        }

        const isCompleted = this.progressData[subject][itemType][itemId];
        this.progressData[subject][itemType][itemId] = !isCompleted;

        // Update button appearance
        this.updateButtonState(button, !isCompleted);

        // Save progress and update displays
        this.saveProgress();
        this.updateAllProgressDisplays();
    }

    /**
     * Update button appearance based on completion status
     */
    updateButtonState(button, isCompleted) {
        if (isCompleted) {
            button.textContent = 'Completed ✓';
            button.classList.add('completed');
            button.disabled = false; // Allow unchecking
        } else {
            button.textContent = 'Mark as Done';
            button.classList.remove('completed');
            button.disabled = false;
        }
    }

    /**
     * Calculate progress percentage for a subject
     */
    calculateSubjectProgress(subject) {
        if (!this.subjectResources[subject] || !this.progressData[subject]) {
            return 0;
        }

        let totalItems = 0;
        let completedItems = 0;

        // Count courses
        const courses = this.subjectResources[subject].courses || [];
        totalItems += courses.length;
        courses.forEach(course => {
            if (this.progressData[subject].courses && this.progressData[subject].courses[course.id]) {
                completedItems++;
            }
        });

        // Count PDFs
        const pdfs = this.subjectResources[subject].pdfs || [];
        totalItems += pdfs.length;
        pdfs.forEach(pdf => {
            if (this.progressData[subject].pdfs && this.progressData[subject].pdfs[pdf.id]) {
                completedItems++;
            }
        });

        // Count videos
        const videos = this.subjectResources[subject].videos || [];
        totalItems += videos.length;
        videos.forEach(video => {
            if (this.progressData[subject].videos && this.progressData[subject].videos[video.id]) {
                completedItems++;
            }
        });

        return totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
    }

    /**
     * Calculate overall progress across all subjects
     */
    calculateOverallProgress() {
        const subjects = ['python', 'java', 'c'];
        const subjectProgresses = subjects.map(subject => this.calculateSubjectProgress(subject));
        const averageProgress = subjectProgresses.reduce((sum, progress) => sum + progress, 0) / subjects.length;
        return Math.round(averageProgress);
    }

    /**
     * Get completed items count for a subject
     */
    getCompletedItemsCount(subject) {
        if (!this.progressData[subject]) return 0;

        let completed = 0;
        const subjectData = this.progressData[subject];

        Object.values(subjectData.courses || {}).forEach(status => status && completed++);
        Object.values(subjectData.pdfs || {}).forEach(status => status && completed++);
        Object.values(subjectData.videos || {}).forEach(status => status && completed++);

        return completed;
    }

    /**
     * Get total items count for a subject
     */
    getTotalItemsCount(subject) {
        if (!this.subjectResources[subject]) return 0;

        const courses = this.subjectResources[subject].courses?.length || 0;
        const pdfs = this.subjectResources[subject].pdfs?.length || 0;
        const videos = this.subjectResources[subject].videos?.length || 0;

        return courses + pdfs + videos;
    }

    /**
     * Update dashboard progress displays
     */
    updateDashboardProgress() {
        // Update overall progress
        const overallProgress = this.calculateOverallProgress();
        const progressFill = document.getElementById('overall-progress');
        const progressPercentage = document.getElementById('progress-percentage');
        
        if (progressFill) {
            progressFill.style.width = `${overallProgress}%`;
        }
        if (progressPercentage) {
            progressPercentage.textContent = `${overallProgress}%`;
        }

        // Update subject progress bars
        ['python', 'java', 'c'].forEach(subject => {
            const progress = this.calculateSubjectProgress(subject);
            const progressElement = document.getElementById(`${subject}-progress`);
            if (progressElement) {
                progressElement.style.width = `${progress}%`;
            }
        });

        // Update courses completed count
        const totalCompleted = ['python', 'java', 'c'].reduce((sum, subject) => {
            return sum + this.getCompletedItemsCount(subject);
        }, 0);
        
        const coursesCompletedElement = document.getElementById('courses-completed');
        if (coursesCompletedElement) {
            coursesCompletedElement.textContent = totalCompleted;
        }
    }

    /**
     * Update subject page progress display
     */
    updateSubjectProgress(subject) {
        const progress = this.calculateSubjectProgress(subject);
        const completed = this.getCompletedItemsCount(subject);
        const total = this.getTotalItemsCount(subject);

        // Update progress bar
        const progressFill = document.getElementById('subject-progress-fill');
        if (progressFill) {
            progressFill.style.width = `${progress}%`;
        }

        // Update progress text
        const progressText = document.getElementById('subject-progress-text');
        if (progressText) {
            progressText.textContent = `${completed} of ${total} items completed (${progress}%)`;
        }

        // Update subject name in progress section
        const progressSubjectName = document.getElementById('progress-subject-name');
        if (progressSubjectName) {
            progressSubjectName.textContent = subject.charAt(0).toUpperCase() + subject.slice(1);
        }
    }

    /**
     * Update all progress displays
     */
    updateAllProgressDisplays() {
        this.updateDashboardProgress();
        
        // Update current subject if on subject page
        const currentRoute = window.location.hash.slice(1);
        if (['python', 'java', 'c'].includes(currentRoute)) {
            this.updateSubjectProgress(currentRoute);
        }
    }

    /**
     * Load subject resources into the page
     */
    loadSubjectResources(subject) {
        if (!this.subjectResources[subject]) return;

        const resources = this.subjectResources[subject];

        // Load courses
        this.loadResourceSection('course-links', resources.courses, 'course', subject);
        
        // Load PDFs
        this.loadResourceSection('pdf-resources', resources.pdfs, 'pdf', subject);
        
        // Load videos
        this.loadVideoSection('video-resources', resources.videos, 'video', subject);

        // Update progress for this subject
        this.updateSubjectProgress(subject);
    }

    /**
     * Load resources into a section
     */
    loadResourceSection(containerId, resources, type, subject) {
        const container = document.getElementById(containerId);
        if (!container || !resources) return;

        container.innerHTML = '';

        resources.forEach(resource => {
            const resourceDiv = document.createElement('div');
            resourceDiv.className = 'resource-item';
            
            const isCompleted = this.progressData[subject] && 
                              this.progressData[subject][type + 's'] && 
                              this.progressData[subject][type + 's'][resource.id];

            resourceDiv.innerHTML = `
                <a href="${resource.url}" class="resource-link" target="_blank">${resource.title}</a>
                ${resource.description ? `<p class="resource-description">${resource.description}</p>` : ''}
                <button class="mark-done-btn ${isCompleted ? 'completed' : ''}" 
                        data-type="${type}s" 
                        data-id="${resource.id}" 
                        data-subject="${subject}">
                    ${isCompleted ? 'Completed ✓' : 'Mark as Done'}
                </button>
            `;

            container.appendChild(resourceDiv);
        });
    }

    /**
     * Load video resources with thumbnails
     */
    loadVideoSection(containerId, videos, type, subject) {
        const container = document.getElementById(containerId);
        if (!container || !videos) return;

        container.innerHTML = '';

        videos.forEach(video => {
            const videoDiv = document.createElement('div');
            videoDiv.className = 'resource-item video-item';
            
            const isCompleted = this.progressData[subject] && 
                              this.progressData[subject][type + 's'] && 
                              this.progressData[subject][type + 's'][video.id];

            videoDiv.innerHTML = `
                <div class="video-thumbnail" onclick="window.open('${video.url}', '_blank')">
                    <img src="${video.thumbnail}" alt="${video.title}" onerror="this.src='data:image/svg+xml,<svg xmlns=\\"http://www.w3.org/2000/svg\\" width=\\"120\\" height=\\"90\\" viewBox=\\"0 0 120 90\\"><rect width=\\"120\\" height=\\"90\\" fill=\\"%23f0f0f0\\"/><text x=\\"60\\" y=\\"50\\" text-anchor=\\"middle\\" fill=\\"%23666\\">Video</text></svg>'">
                    <div class="play-button">▶</div>
                </div>
                <a href="${video.url}" class="resource-link" target="_blank">${video.title}</a>
                <button class="mark-done-btn ${isCompleted ? 'completed' : ''}" 
                        data-type="${type}s" 
                        data-id="${video.id}" 
                        data-subject="${subject}">
                    ${isCompleted ? 'Completed ✓' : 'Mark as Done'}
                </button>
            `;

            container.appendChild(videoDiv);
        });
    }

    /**
     * Get current course being studied (most recent activity)
     */
    getCurrentCourse() {
        // Find the subject with the most recent activity
        const subjects = ['python', 'java', 'c'];
        let currentSubject = null;
        let maxProgress = -1;

        subjects.forEach(subject => {
            const progress = this.calculateSubjectProgress(subject);
            if (progress > maxProgress && progress > 0) {
                maxProgress = progress;
                currentSubject = subject;
            }
        });

        return currentSubject;
    }

    /**
     * Update current course display on dashboard
     */
    updateCurrentCourse() {
        const currentCourse = this.getCurrentCourse();
        const currentCourseDiv = document.getElementById('current-course');
        
        if (currentCourseDiv) {
            if (currentCourse) {
                const progress = this.calculateSubjectProgress(currentCourse);
                currentCourseDiv.innerHTML = `
                    <h4>${currentCourse.charAt(0).toUpperCase() + currentCourse.slice(1)} Programming</h4>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${progress}%"></div>
                    </div>
                    <p>Progress: ${progress}%</p>
                    <button class="btn btn-primary" onclick="window.router.navigate('${currentCourse}')">Continue Learning</button>
                `;
            } else {
                currentCourseDiv.innerHTML = `
                    <p>No active course. Start learning by selecting a subject below!</p>
                `;
            }
        }
    }
}

// Initialize progress manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.progressManager = new ProgressManager();
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ProgressManager;
}
