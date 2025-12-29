function calculateEMI() {
    const principal = parseFloat(document.getElementById("principal").value);
    const rate = parseFloat(document.getElementById("rate").value);
    const term = parseFloat(document.getElementById("term").value);
    const interest = parseFloat(document.getElementById("interest").value);
    const loan = parseFloat(document.getElementById("loan").value);

    if (isNaN(principal) || isNaN(rate) || isNaN(term) || isNaN(interest) || isNaN(loan)) {
        alert("Please enter valid numbers for all fields.");
        return;
    }

    if (principal < 0 || rate < 0 || term < 0 || interest < 0 || loan < 0) {
        alert("Please enter non-negative values for all fields.");
        return;
    }

    const EMI = principal * rate * interest / loan;
    document.getElementById("EMI").textContent = EMI.toFixed(2);
}