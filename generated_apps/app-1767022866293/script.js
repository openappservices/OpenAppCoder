function calculate() {
    var num1 = parseFloat(document.getElementById("num1").value);
    var num2 = parseFloat(document.getElementById("num2").value);
    if (isNaN(num1) || isNaN(num2)) {
        document.getElementById("result").textContent = "Error: Please enter valid numbers.";
        return;
    }
    var result = num1 + num2;
    document.getElementById("result").textContent = result;
}