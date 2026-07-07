// ============ ELEMENTS ============
const expressionEl = document.getElementById("expression");
const resultEl = document.getElementById("result");
const keys = document.querySelectorAll(".key");

// ============ STATE ============
let expression = "";       // what the user has typed, e.g. "12+8×2"
let justEvaluated = false; // true right after pressing "="

const OPERATORS = ["+", "−", "×", "÷"];

// ============ HELPERS ============
function isOperator(ch) {
  return OPERATORS.includes(ch);
}

function lastChar() {
  return expression.slice(-1);
}

function sanitizeForEval(expr) {
  return expr
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/%/g, "/100");
}

function safeEvaluate(expr) {
  const clean = sanitizeForEval(expr);
  if (!/^[0-9+\-*/.() ]+$/.test(clean)) return null;
  try {
    // eslint-disable-next-line no-new-func
    const value = Function(`"use strict"; return (${clean})`)();
    if (typeof value !== "number" || !isFinite(value)) return null;
    return value;
  } catch {
    return null;
  }
}

function formatNumber(num) {
  if (Number.isInteger(num)) return num.toString();
  return parseFloat(num.toFixed(8)).toString();
}

// ============ RENDER ============
function updateDisplay() {
  expressionEl.textContent = expression;
  resultEl.classList.remove("error");

  if (expression === "") {
    resultEl.textContent = "0";
    return;
  }

  // live preview: only evaluate if expression doesn't end in an operator/dot
  const trimmedEnd = lastChar();
  if (isOperator(trimmedEnd) || trimmedEnd === "." || trimmedEnd === "(") {
    return; // keep showing previous result, don't attempt eval yet
  }

  const value = safeEvaluate(expression);
  if (value !== null) {
    resultEl.textContent = formatNumber(value);
  }
}

// ============ INPUT HANDLERS ============
function appendValue(val) {
  if (justEvaluated) {
    // start fresh if a number is typed after "=", otherwise continue with result
    if (isOperator(val)) {
      expression = resultEl.textContent;
    } else {
      expression = "";
    }
    justEvaluated = false;
  }

  // prevent two operators in a row (replace the last one)
  if (isOperator(val) && isOperator(lastChar())) {
    expression = expression.slice(0, -1) + val;
    updateDisplay();
    return;
  }

  // prevent multiple decimal points in the current number segment
  if (val === ".") {
    const segments = expression.split(/[+−×÷]/);
    const currentSegment = segments[segments.length - 1];
    if (currentSegment.includes(".")) return;
    if (currentSegment === "") val = "0.";
  }

  // don't allow an operator as the very first character (except minus is fine actually, but keep simple)
  if (expression === "" && isOperator(val)) return;

  expression += val;
  updateDisplay();
}

function clearAll() {
  expression = "";
  justEvaluated = false;
  updateDisplay();
}

function deleteLast() {
  if (justEvaluated) {
    clearAll();
    return;
  }
  expression = expression.slice(0, -1);
  updateDisplay();
}

function applyPercent() {
  if (expression === "") return;
  const value = safeEvaluate(expression);
  if (value !== null) {
    expression = formatNumber(value / 100);
    updateDisplay();
  }
}

function evaluateExpression() {
  if (expression === "") return;
  const value = safeEvaluate(expression);
  if (value === null) {
    resultEl.textContent = "Error";
    resultEl.classList.add("error");
    expression = "";
    justEvaluated = false;
    return;
  }
  expressionEl.textContent = expression + " =";
  resultEl.textContent = formatNumber(value);
  expression = formatNumber(value);
  justEvaluated = true;
}

// ============ BUTTON CLICKS ============
keys.forEach(key => {
  key.addEventListener("click", () => {
    flashKey(key);
    const action = key.dataset.action;
    const value = key.dataset.value;

    if (action === "clear") clearAll();
    else if (action === "delete") deleteLast();
    else if (action === "percent") applyPercent();
    else if (action === "equals") evaluateExpression();
    else if (value) appendValue(value);
  });
});

function flashKey(key) {
  key.classList.add("pressed");
  setTimeout(() => key.classList.remove("pressed"), 100);
}

function findKeyByValue(val) {
  return [...keys].find(k => k.dataset.value === val);
}

// ============ KEYBOARD SUPPORT ============
const keyMap = {
  "+": "+",
  "-": "−",
  "*": "×",
  "/": "÷",
  "%": "%"
};

document.addEventListener("keydown", (e) => {
  const k = e.key;

  if (/^[0-9]$/.test(k)) {
    appendValue(k);
    flashKey(findKeyByValue(k));
  } else if (k === ".") {
    appendValue(".");
    flashKey(findKeyByValue("."));
  } else if (["+", "-", "*", "/"].includes(k)) {
    const mapped = keyMap[k];
    appendValue(mapped);
    flashKey(findKeyByValue(mapped));
  } else if (k === "Enter" || k === "=") {
    e.preventDefault();
    evaluateExpression();
  } else if (k === "Backspace") {
    deleteLast();
  } else if (k === "Escape") {
    clearAll();
  } else if (k === "%") {
    applyPercent();
  }
});

// ============ INIT ============
updateDisplay();
