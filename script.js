let gpaChartInstance = null; 
let semesterData = {
    "1": [], "2": [], "3": [], "4": [],
    "5": [], "6": [], "7": [], "8": []
};
let currentSemester = "1";
let currentlyEditingIndex = null; 
let subjectIndexToDelete = null; 

function showToast(message, type = 'error') { 
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.classList.add("toast", type); 
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add("fading-out");
        toast.addEventListener('animationend', () => {
            toast.remove();
        });
    }, 2500);
}

// --- Refresh Modal Logic ---
function openRefreshModal() {
    document.getElementById("refreshModal").style.display = "flex";
}

function closeRefreshModal() {
    document.getElementById("refreshModal").style.display = "none";
}

function confirmRefresh() {
    // Reset data
    semesterData = {
        "1": [], "2": [], "3": [], "4": [],
        "5": [], "6": [], "7": [], "8": []
    };
    
    // Reset UI
    document.getElementById("userName").value = "";
    document.getElementById("userDept").value = "";
    document.getElementById("userRoll").value = "";
    document.getElementById("semesterSelect").value = "1";
    currentSemester = "1";
    
    cancelEdit();
    renderSubjectList();
    hideResults();
    closeRefreshModal();
    showToast("Calculator reset successfully!", "success");
}

function openDeleteModal(index) {
    subjectIndexToDelete = index;
    document.getElementById("deleteModal").style.display = "flex";
}

function closeDeleteModal() {
    subjectIndexToDelete = null;
    document.getElementById("deleteModal").style.display = "none";
}

function confirmDelete() {
    if (subjectIndexToDelete === null) return;
    
    const index = subjectIndexToDelete;
    const list = document.getElementById("subject-list");
    const item = list.querySelectorAll(".subject-item")[index];
    
    if (item) {
        list.classList.add("deleting"); 
        item.classList.add("fading-out"); 
    }
    
    closeDeleteModal();

    setTimeout(() => {
        semesterData[currentSemester].splice(index, 1);
        
        if (index === currentlyEditingIndex) {
            cancelEdit();
        }
        
        renderSubjectList(); 
        hideResults();
        if (list) list.classList.remove("deleting"); 
        showToast("Subject deleted.", 'success');
    }, 300); 
}

function toggleDarkMode() {
    document.body.classList.toggle("dark");

    if (document.getElementById("results").classList.contains("visible")) { 
        calculateCGPA(); 
    }
}

function hideResults() {
    document.getElementById("results").classList.remove("visible"); 

    if (gpaChartInstance) {
        gpaChartInstance.destroy();
        gpaChartInstance = null;
    }
}

function changeSemester() {
    currentSemester = document.getElementById("semesterSelect").value;
    cancelEdit(); 
    renderSubjectList();
    hideResults();
}

function addOrUpdateSubject() {
    const nameInput = document.getElementById("subjectName");
    const creditsInput = document.getElementById("credits");
    const gradeSelect = document.getElementById("grade");

    const name = nameInput.value.trim() || `Subject ${semesterData[currentSemester].length + 1}`;
    const credits = parseInt(creditsInput.value);
    const gradePoint = parseInt(gradeSelect.value);
    const gradeText = gradeSelect.selectedOptions[0].text;

    if (!credits || credits <= 0) {
        showToast("Please enter valid credits (a number > 0).", 'error'); 
        return;
    }

    if (currentlyEditingIndex !== null) {
        const subject = semesterData[currentSemester][currentlyEditingIndex];
        subject.name = name;
        subject.credits = credits;
        subject.gradePoint = gradePoint;
        subject.grade = gradeText;
        showToast("Subject updated!", 'success'); 
    } else {
        semesterData[currentSemester].push({ name, credits, gradePoint, grade: gradeText });
        showToast("Subject added!", 'success'); 
    }
    
    cancelEdit(); 
    renderSubjectList();
    hideResults();
}

function editSubject(index) {
    if (currentlyEditingIndex !== null) {
        cancelEdit();
    }
    
    const sub = semesterData[currentSemester][index];
    currentlyEditingIndex = index;

    document.getElementById("subjectName").value = sub.name;
    document.getElementById("credits").value = sub.credits;
    document.getElementById("grade").value = sub.gradePoint;

    const formActions = document.getElementById("formActions");
    formActions.classList.add("edit-mode"); 
    formActions.innerHTML = `
        <button class="update-btn" onclick="addOrUpdateSubject()">💾 Update Subject</button>
        <button class="cancel-btn" onclick="cancelEdit()">❌ Cancel</button>
    `;

    document.getElementById("subject-list").classList.add("editing");
    document.querySelectorAll("#subject-list .subject-item")[index].classList.add("editing-item");

    document.getElementById("subjectInputArea").scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    document.getElementById("subjectName").focus();
}

function cancelEdit() {
    currentlyEditingIndex = null;
    
    document.getElementById("subjectName").value = "";
    document.getElementById("credits").value = "";
    document.getElementById("grade").value = "10";

    const formActions = document.getElementById("formActions");
    formActions.classList.remove("edit-mode");
    formActions.innerHTML = `<button class="add-btn" onclick="addOrUpdateSubject()">➕ Add Subject</button>`;
    
    document.getElementById("subject-list").classList.remove("editing");
    const editingItem = document.querySelector("#subject-list .editing-item");
    if (editingItem) {
        editingItem.classList.remove("editing-item");
    }
}

function removeSubject(index) {
    openDeleteModal(index);
}

function renderSubjectList() {
    const list = document.getElementById("subject-list");
    list.innerHTML = ""; 

    if (semesterData[currentSemester].length === 0) {
        list.innerHTML = "<p style='text-align: center; opacity: 0.7;'>No subjects added for this semester yet.</p>";
        return;
    }

    semesterData[currentSemester].forEach((sub, i) => {
        let gradeClass = "grade-red";
        if (sub.gradePoint >= 9) gradeClass = "grade-green";
        else if (sub.gradePoint >= 7) gradeClass = "grade-yellow";
        
        const div = document.createElement("div");
        div.classList.add("subject-item");
        div.style.animationDelay = `${i * 50}ms`; 
        
        div.innerHTML = `
            <span>${sub.name} | Credits: ${sub.credits} | Grade: <span class="${gradeClass}">${sub.grade}</span></span>
            <div>
                <button class="edit-btn" onclick="editSubject(${i})" title="Edit Subject">✏️</button>
                <button class="delete-btn" onclick="removeSubject(${i})" title="Delete Subject">❌</button>
            </div>`;
        list.appendChild(div);
    });
}

function calculateCGPA() {
    let totalCredits = 0;
    let totalGradePoints = 0;
    let hasSubjects = false;

    let semesterGPADetails = []; 
    const gpaList = document.getElementById("semesterGpaList");
    const gpaContainer = document.getElementById("semesterGpaContainer");
    gpaList.innerHTML = ""; 
    
    cancelEdit(); 

    Object.keys(semesterData).forEach(sem => {
        const subjects = semesterData[sem];
        let semCredits = 0;
        let semGradePoints = 0;

        if (subjects.length > 0) {
            hasSubjects = true;
            subjects.forEach(sub => {
                semCredits += sub.credits;
                semGradePoints += sub.credits * sub.gradePoint;
            });

            totalCredits += semCredits;
            totalGradePoints += semGradePoints;

            if (semCredits > 0) {
                const semGPA = (semGradePoints / semCredits).toFixed(2);
                semesterGPADetails.push({ sem: `Sem ${sem}`, gpa: parseFloat(semGPA) });
                
                const li = document.createElement("li");
                li.innerHTML = `<span>Semester ${sem}</span> <span>GPA: ${semGPA}</span>`;
                gpaList.appendChild(li);
            }
        }
    });

    if (!hasSubjects) {
        showToast("No subjects added to any semester yet!", 'error'); 
        return;
    }
    
    if (totalCredits === 0) {
        showToast("Total credits are zero. Cannot calculate CGPA.", 'error'); 
        return;
    }

    if(semesterGPADetails.length > 0) {
        gpaContainer.style.display = "block";
    } else {
        gpaContainer.style.display = "none";
    }

    const cgpa = (totalGradePoints / totalCredits).toFixed(2);
    const remark = cgpa >= 9.5 ? "🌟 Outstanding Performance!" :
                   cgpa >= 9.0 ? "Excellent! Keep it up!" :
                   cgpa >= 8.0 ? "👍 Very Good! You're doing great." :
                   cgpa >= 7.0 ? "Good. Keep pushing." :
                   cgpa >= 6.0 ? "Satisfactory. Room for improvement." :
                   cgpa >= 5.0 ? "Pass. Need to focus more." :
                   "📘 Needs significant improvement.";
    
    document.getElementById("results").classList.add("visible"); 
    
    document.getElementById("totalCredits").textContent = totalCredits;
    document.getElementById("totalGradePoints").textContent = totalGradePoints;
    document.getElementById("finalCGPA").textContent = cgpa;
    document.getElementById("remarkText").innerHTML = `
        Remark: <b>${remark}</b>`;
    
    renderComparisonChart(semesterGPADetails);

    if (window.innerWidth < 768) {
        document.getElementById("results").scrollIntoView({ behavior: 'smooth' });
    }
}

function renderComparisonChart(semesterGPADetails) {
    const ctx = document.getElementById('gpaChart').getContext('2d');
    
    if (gpaChartInstance) {
        gpaChartInstance.destroy();
    }

    if (semesterGPADetails.length === 0) return; 

    const labels = semesterGPADetails.map(item => item.sem);
    const data = semesterGPADetails.map(item => item.gpa);
    
    const isDark = document.body.classList.contains('dark');
    const tickColor = isDark ? '#e0e0e0' : '#333';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
    const primaryColor = isDark ? 'rgba(144, 202, 249, 1)' : 'rgba(76, 175, 80, 1)'; 
    const primaryColorBg = isDark ? 'rgba(144, 202, 249, 0.2)' : 'rgba(76, 175, 80, 0.2)';

    gpaChartInstance = new Chart(ctx, {
        type: 'line', 
        data: {
            labels: labels,
            datasets: [{
                label: 'Semester GPA',
                data: data,
                backgroundColor: primaryColorBg,
                borderColor: primaryColor,
                borderWidth: 2,
                fill: true,
                tension: 0.1 
            }]
        },
        options: {
            devicePixelRatio: 2, 
            responsive: true,
            maintainAspectRatio: true,
            scales: {
                y: {
                    beginAtZero: false, 
                    min: 5,
                    max: 10,
                    ticks: {
                        color: tickColor
                    },
                    grid: {
                        color: gridColor
                    }
                },
                x: {
                    ticks: {
                        color: tickColor
                    },
                    grid: {
                        display: false
                    }
                }
            },
            plugins: {
                legend: {
                    display: false 
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `GPA: ${context.raw}`;
                        }
                    }
                }
            }
        }
    });
}

function downloadPDF() {
    if (window.jspdf && !window.jsPDF) {
        window.jsPDF = window.jspdf.jsPDF;
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {
        showToast("Error: PDF library not loaded.", 'error'); 
        return;
    }
    
    const totalCreditsElem = document.getElementById("totalCredits");
    if (!totalCreditsElem || !document.getElementById("results").classList.contains("visible")) { 
        showToast("Error: Please calculate CGPA first.", 'error'); 
        return;
    }
    
    const downloadBtn = document.getElementById("downloadPdfBtn");
    downloadBtn.disabled = true;
    downloadBtn.textContent = "📄 Generating PDF...";

    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        const date = new Date();
        const dateStr = `${date.getDate().toString().padStart(2, '0')}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getFullYear()}`;
        const filename = `CGPA_Report_${dateStr.replace(/-/g, '_')}.pdf`;

        const userName = document.getElementById("userName").value.trim() || "Student";
        const userDept = document.getElementById("userDept").value.trim() || "N/A";
        const userRoll = document.getElementById("userRoll").value.trim() || "N/A";

        doc.setFontSize(20);
        doc.setFont("helvetica", "bold");
        doc.text("CGPA Report", 105, 20, { align: "center" });

        doc.setFontSize(12);
        doc.setFont("helvetica", "normal");
        doc.text(`Generated on: ${dateStr}`, 105, 30, { align: "center" });

        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.text("Name:", 14, 40);
        doc.setFont("helvetica", "normal");
        doc.text(userName, 40, 40);

        doc.setFont("helvetica", "bold");
        doc.text("Department:", 14, 47);
        doc.setFont("helvetica", "normal");
        doc.text(userDept, 40, 47);

        doc.setFont("helvetica", "bold");
        doc.text("Roll No:", 14, 54);
        doc.setFont("helvetica", "normal");
        doc.text(userRoll, 40, 54);

        let startY = 65; 
        let hasSubjects = false;

        const gpaListItems = document.querySelectorAll("#semesterGpaList li");
        if (gpaListItems.length > 0) {
            doc.setFontSize(16);
            doc.setFont("helvetica", "bold");
            doc.text("Semester Performance", 14, startY);
            startY += 8;
            
            const gpaBody = [];
            gpaListItems.forEach(item => {
                gpaBody.push(item.innerText.split(': GPA '));
            });
            
            doc.autoTable({
                head: [["Semester", "GPA"]],
                body: gpaBody,
                startY: startY,
                theme: 'grid',
                headStyles: { 
                    fillColor: [76, 175, 80],
                    1: { halign: 'right' } 
                },
                columnStyles: {
                    1: { halign: 'right' } 
                }
            });
            startY = doc.autoTable.previous.finalY + 15;
        }

        Object.keys(semesterData).forEach(sem => {
            const subjects = semesterData[sem];
            if (subjects.length > 0) {
                hasSubjects = true;
                if (startY > 260) { 
                    doc.addPage();
                    startY = 20;
                }
                doc.setFontSize(16);
                doc.setFont("helvetica", "bold");
                doc.text(`Detailed Subjects: Semester ${sem}`, 14, startY);
                startY += 8;

                const head = [["Subject Name", "Credits", "Grade", "Grade Point"]];
                const body = subjects.map(sub => [sub.name, sub.credits, sub.grade, sub.gradePoint]);

                doc.autoTable({
                    head: head,
                    body: body,
                    startY: startY,
                    theme: 'striped',
                    headStyles: { fillColor: [76, 175, 80] }
                });

                startY = doc.autoTable.previous.finalY + 15;
            }
        });

        if (!hasSubjects) {
            showToast("No subjects found.", 'error'); 
            downloadBtn.disabled = false; 
            downloadBtn.textContent = "📄 Download Results as PDF";
            return; 
        }

        const totalCredits = totalCreditsElem.textContent; 
        const totalGP = document.getElementById("totalGradePoints").textContent;
        const finalCGPA = document.getElementById("finalCGPA").textContent;
        const remarkText = document.getElementById("remarkText").innerText;

        if (startY > 220) { 
            doc.addPage();
            startY = 20;
        }

        doc.setFontSize(18);
        doc.setFont("helvetica", "bold");
        doc.text("Overall Results", 14, startY);
        startY += 10;

        doc.setFontSize(12);
        doc.setFont("helvetica", "normal");
        
        doc.text(`Total Credits Earned: ${totalCredits}`, 14, startY);
        startY += 7;
        doc.text(`Total Grade Points: ${totalGP}`, 14, startY);
        startY += 10;

        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text(`Final CGPA: ${finalCGPA}`, 14, startY);
        startY += 10;
        
        doc.setFontSize(12);
        doc.setFont("helvetica", "italic");
        doc.text(remarkText, 14, startY);
        startY += 15;
        
        const chartCanvas = document.getElementById('gpaChart');
        if (chartCanvas && gpaChartInstance) {
            if (startY > 150) { 
                doc.addPage();
                startY = 20;
            }
            doc.setFontSize(16);
            doc.setFont("helvetica", "bold");
            doc.text("Performance Chart", 14, startY);
            startY += 10;
            
            // Capture image at high resolution
            const chartImage = chartCanvas.toDataURL('image/png', 1.0);
            doc.addImage(chartImage, 'PNG', 14, startY, 180, 90); 
        }

        doc.save(filename);
        showToast("PDF downloaded!", 'success'); 

    } catch (e) {
        console.error("Error during PDF generation:", e);
        showToast("Error generating PDF.", 'error'); 
    } finally {
        downloadBtn.disabled = false;
        downloadBtn.textContent = "📄 Download Results as PDF";
    }
}

window.onload = () => {
    renderSubjectList();
    if (window.jspdf) {
        window.jsPDF = window.jspdf.jsPDF;
    }
};