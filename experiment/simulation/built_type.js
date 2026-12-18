var input = document.getElementById("input_2");
var startButton = document.getElementById("btn_1");
var nextButton = document.getElementById("btn_2");
var resetButton = document.getElementById("btn_3");
var stepPanel = document.getElementById("id");
var stepIds = ["1", "2", "3"];
var currentStep = 0;
var inputValue = "";
var pythonType = "";
var pythonValue = "";

nextButton.disabled = true;

function getPythonType(value) {
  var trimmedValue = value.trim();

  if (/^[+-]?\d+$/.test(trimmedValue)) {
    return "int";
  }

  if (/^[+-]?(?:(?:\d+\.\d*|\.\d+)(?:e[+-]?\d+)?|\d+e[+-]?\d+)$/i.test(trimmedValue)) {
    return "float";
  }

  if (trimmedValue === "()" ||
      (trimmedValue[0] === "(" && trimmedValue[trimmedValue.length - 1] === ")" &&
       hasTopLevelSeparator(trimmedValue.slice(1, -1), ","))) {
    return "tuple";
  }

  if (trimmedValue === "{}" ||
      (trimmedValue[0] === "{" && trimmedValue[trimmedValue.length - 1] === "}" &&
       hasTopLevelSeparator(trimmedValue.slice(1, -1), ":"))) {
    return "dict";
  }

  if (getDictionaryLiteral(trimmedValue) !== null) {
    return "dict";
  }

  return "str";
}

function findTopLevelSeparator(value, separator) {
  var depth = 0;
  var quote = "";
  var escaped = false;

  for (var i = 0; i < value.length; i++) {
    var character = value[i];

    if (quote) {
      if (escaped) {
        escaped = false;
      } else if (character === "\\") {
        escaped = true;
      } else if (character === quote) {
        quote = "";
      }
      continue;
    }

    if (character === "'" || character === '"') {
      quote = character;
    } else if (character === "(" || character === "[" || character === "{") {
      depth++;
    } else if (character === ")" || character === "]" || character === "}") {
      depth--;
    } else if (depth === 0 && character === separator) {
      return i;
    }
  }

  return -1;
}

function hasTopLevelSeparator(value, separator) {
  return findTopLevelSeparator(value, separator) !== -1;
}

function splitTopLevel(value, separator) {
  var parts = [];
  var start = 0;
  var separatorIndex = findTopLevelSeparator(value, separator);

  while (separatorIndex !== -1) {
    parts.push(value.slice(start, start + separatorIndex));
    start += separatorIndex + 1;
    separatorIndex = findTopLevelSeparator(value.slice(start), separator);
  }

  parts.push(value.slice(start));
  return parts;
}

function formatDictionaryToken(value) {
  var trimmedValue = value.trim();
  if (!trimmedValue) {
    return null;
  }

  if (/^[+-]?\d+$/.test(trimmedValue) ||
      /^[+-]?(?:(?:\d+\.\d*|\.\d+)(?:e[+-]?\d+)?|\d+e[+-]?\d+)$/i.test(trimmedValue) ||
      /^(None|True|False)$/.test(trimmedValue) ||
      (/^(['"]).*\1$/.test(trimmedValue)) ||
      ((trimmedValue[0] === "(" && trimmedValue[trimmedValue.length - 1] === ")") ||
       (trimmedValue[0] === "[" && trimmedValue[trimmedValue.length - 1] === "]") ||
       (trimmedValue[0] === "{" && trimmedValue[trimmedValue.length - 1] === "}"))) {
    return trimmedValue;
  }

  return toPythonStringLiteral(trimmedValue);
}

function getDictionaryLiteral(value) {
  var trimmedValue = value.trim();
  if (trimmedValue[0] === "{" && trimmedValue[trimmedValue.length - 1] === "}") {
    return trimmedValue;
  }

  var entries = splitTopLevel(trimmedValue, ",");
  if (entries.length === 0) {
    return null;
  }

  var formattedEntries = [];
  for (var i = 0; i < entries.length; i++) {
    var separatorIndex = findTopLevelSeparator(entries[i], ":");
    if (separatorIndex === -1) {
      return null;
    }

    var key = formatDictionaryToken(entries[i].slice(0, separatorIndex));
    var entryValue = formatDictionaryToken(entries[i].slice(separatorIndex + 1));
    if (key === null || entryValue === null) {
      return null;
    }

    formattedEntries.push(key + ": " + entryValue);
  }

  return "{" + formattedEntries.join(", ") + "}";
}

function toPythonStringLiteral(value) {
  return "'" + value
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/\r/g, "\\r")
    .replace(/\n/g, "\\n")
    .replace(/\t/g, "\\t") + "'";
}

startButton.onclick = function () {
  inputValue = input.value;
  if (inputValue.trim().length === 0) {
    alert("Please enter a value.");
    return;
  }

  pythonType = getPythonType(inputValue);
  pythonValue = pythonType === "dict"
    ? getDictionaryLiteral(inputValue)
    : pythonType === "str" ? toPythonStringLiteral(inputValue) : inputValue.trim();
  document.getElementById("input-value").textContent = pythonValue;
  stepPanel.style.display = "block";
  startButton.disabled = true;
  nextButton.disabled = false;
};

nextButton.onclick = function () {
  if (currentStep >= stepIds.length) {
    alert("Program Completed");
    return;
  }

  var stepId = stepIds[currentStep];
  document.getElementById(stepId).style.color = "red";

  if (currentStep === 0) {
    document.getElementById("r0").style.display = "table-cell";
    document.getElementById("r2").style.display = "table-cell";
    document.getElementById("r2").textContent = pythonType === "str" ? inputValue : pythonValue;
  } else if (currentStep === 1) {
    document.getElementById("r1").style.display = "table-cell";
    document.getElementById("r3").style.display = "table-cell";
    document.getElementById("r3").textContent = "<class '" + pythonType + "'>";
  } else {
    document.getElementById("r4").style.display = "table-cell";
    document.getElementById("r5").style.display = "table-cell";
    document.getElementById("r5").textContent = "<class '" + pythonType + "'>";
  }

  currentStep++;
};

resetButton.onclick = function () {
  window.location.reload(true);
};
