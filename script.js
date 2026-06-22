const form = document.getElementById("transaction-form");
const description = document.getElementById("description");
const amount = document.getElementById("amount");
const type = document.getElementById("type");

const balanceEl = document.getElementById("balance");
const incomeEl = document.getElementById("income");
const expenseEl = document.getElementById("expense");
const savingsEl = document.getElementById("savings"); // Elemen baharu
const list = document.getElementById("transaction-list");

const themeToggle = document.getElementById("theme-toggle");
const budgetInput = document.getElementById("budget-limit");
const budgetAlert = document.getElementById("budget-alert");
const searchInput = document.getElementById("search-input");
const filterType = document.getElementById("filter-type");

const editModal = document.getElementById("edit-modal");
const editForm = document.getElementById("edit-form");
const editIndex = document.getElementById("edit-index");
const editDescription = document.getElementById("edit-description");
const editAmount = document.getElementById("edit-amount");
const editType = document.getElementById("edit-type");

let transactions = JSON.parse(localStorage.getItem("transactions")) || [];
let budgetLimit = parseFloat(localStorage.getItem("budgetLimit")) || 0;
let isDarkMode = localStorage.getItem("darkMode") === "enabled";
let expenseChart = null;

budgetInput.value = budgetLimit > 0 ? budgetLimit : "";
if (isDarkMode) {
    document.body.classList.add("dark-mode");
    themeToggle.textContent = "☀️";
}

function saveData() {
    localStorage.setItem("transactions", JSON.stringify(transactions));
}

function updateUI() {
    list.innerHTML = "";
    let income = 0;
    let expense = 0;
    let savings = 0; // Pembolehubah baharu

    const searchTerm = searchInput.value.toLowerCase().trim();
    const activeFilter = filterType.value;

    // Kira keseluruhan jumlah
    transactions.forEach(t => {
        if (t.type === "income") income += Number(t.amount);
        else if (t.type === "expense") expense += Number(t.amount);
        else if (t.type === "savings") savings += Number(t.amount);
    });

    // Semak had bajet perbelanjaan
    if (budgetLimit > 0 && expense > budgetLimit) {
        budgetAlert.classList.remove("hidden");
    } else {
        budgetAlert.classList.add("hidden");
    }

    // Tapis mengikut carian/jenis untuk paparan senarai
    const filtered = transactions.filter(t => {
        const matchesSearch = t.description.toLowerCase().includes(searchTerm);
        const matchesType = activeFilter === "all" || t.type === activeFilter;
        return matchesSearch && matchesType;
    });

    if (filtered.length === 0) {
        list.innerHTML = `<p style="text-align: center; color: var(--text-light); padding: 15px;">Tiada rekod dijumpai.</p>`;
    }

    filtered.forEach((t) => {
        const masterIndex = transactions.indexOf(t);
        const li = document.createElement("li");
        
        if (t.type === "income") li.className = "history-income";
        else if (t.type === "expense") li.className = "history-expense";
        else li.className = "history-savings";

        let prefix = t.type === 'income' ? '+' : '-';
        if (t.type === 'savings') prefix = '💰'; // Simbol khas untuk simpanan

        li.innerHTML = `
            <div class="info-block">
                <span class="desc">${t.description}</span>
                <span class="amt">${prefix} RM${Number(t.amount).toFixed(2)}</span>
            </div>
            <div class="actions">
                <button class="action-btn" onclick="openEditModal(${masterIndex})" title="Edit">✏️</button>
                <button class="action-btn" onclick="deleteTransaction(${masterIndex})" title="Padam">🗑️</button>
            </div>
        `;
        list.appendChild(li);
    });

    // Formulanya: Duit masuk ditolak perbelanjaan dan duit tabung simpanan
    const balance = income - expense - savings;
    
    incomeEl.textContent = `RM${income.toFixed(2)}`;
    expenseEl.textContent = `RM${expense.toFixed(2)}`;
    savingsEl.textContent = `RM${savings.toFixed(2)}`; // Set nilai kad simpanan
    balanceEl.textContent = balance < 0 ? `-RM${Math.abs(balance).toFixed(2)}` : `RM${balance.toFixed(2)}`;

    updateChart(income, expense, savings);
}

function updateChart(income, expense, savings) {
    const ctx = document.getElementById('expenseChart').getContext('2d');
    
    // Paparan asas jika tiada data
    const noData = income === 0 && expense === 0 && savings === 0;
    const dataSet = noData ? [1, 1, 1] : [income, expense, savings];
    const colors = noData ? ['#cbd5e1', '#e2e8f0', '#f1f5f9'] : ['#10b981', '#ef4444', '#0ea5e9'];

    if (expenseChart) {
        expenseChart.data.datasets[0].data = dataSet;
        expenseChart.data.datasets[0].backgroundColor = colors;
        expenseChart.update();
    } else {
        expenseChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Income', 'Expense', 'Savings'],
                datasets: [{
                    data: dataSet,
                    backgroundColor: colors,
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { 
                        position: 'bottom', 
                        labels: { color: getComputedStyle(document.body).getPropertyValue('--text-dark').trim() } 
                    }
                }
            }
        });
    }
}

form.addEventListener("submit", (e) => {
    e.preventDefault();
    transactions.push({
        description: description.value.trim(),
        amount: parseFloat(amount.value),
        type: type.value
    });
    saveData();
    updateUI();
    form.reset();
});

window.openEditModal = function(index) {
    const t = transactions[index];
    editIndex.value = index;
    editDescription.value = t.description;
    editAmount.value = t.amount;
    editType.value = t.type;
    editModal.classList.add("open");
}

window.closeEditModal = function() {
    editModal.classList.remove("open");
}

editForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const idx = editIndex.value;
    transactions[idx] = {
        description: editDescription.value.trim(),
        amount: parseFloat(editAmount.value),
        type: editType.value
    };
    saveData();
    updateUI();
    closeEditModal();
});

window.deleteTransaction = function(index) {
    if(confirm("Adakah anda pasti mahu memadam transaksi ini?")) {
        transactions.splice(index, 1);
        saveData();
        updateUI();
    }
}

searchInput.addEventListener("input", updateUI);
filterType.addEventListener("change", updateUI);

budgetInput.addEventListener("input", () => {
    budgetLimit = parseFloat(budgetInput.value) || 0;
    localStorage.setItem("budgetLimit", budgetLimit);
    updateUI();
});

themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");
    const modeActive = document.body.classList.contains("dark-mode");
    localStorage.setItem("darkMode", modeActive ? "enabled" : "disabled");
    themeToggle.textContent = modeActive ? "☀️" : "🌙";
    
    if(expenseChart) {
        expenseChart.options.plugins.legend.labels.color = modeActive ? "#f1f5f9" : "#1e293b";
        expenseChart.update();
    }
});

updateUI();