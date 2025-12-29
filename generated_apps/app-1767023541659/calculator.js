// This script handles the calculator logic.  You'll likely need to adjust this
// based on your specific UI framework (e.g., React, Vue, Angular).

function calculate(expression) {
  try {
    const result = eval(expression);
    return result;
  } catch (error) {
    // Handle potential errors like invalid expressions
    console.error("Error evaluating expression:", error);
    return "Error";
  }
}