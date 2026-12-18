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
var pythonDisplayValue = "";

nextButton.disabled = true;

function getPythonType(value) {
  var trimmedValue = value.trim();

  if (/^[+-]?\d+$/.test(trimmedValue)) {
    return "int";
  }

  if (/^[+-]?(?:(?:\d+\.\d*|\.\d+)(?:e[+-]?\d+)?|\d+e[+-]?\d+)$/i.test(trimmedValue)) {
    return "float";
  }

  if (trimmedValue === "True" || trimmedValue === "False") {
    return "bool";
  }

  if (trimmedValue === "None") {
    return "NoneType";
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

  return getPythonStringLiteral(trimmedValue) === null ? "" : "str";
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

function getPythonStringLiteral(value) {
  var trimmedValue = value.trim();
  var delimiter = trimmedValue.slice(0, 3);

  if (delimiter !== "'''" && delimiter !== '"""') {
    delimiter = trimmedValue[0];
    if (delimiter !== "'" && delimiter !== '"') {
      return null;
    }
  }

  if (trimmedValue.length < delimiter.length * 2 ||
      trimmedValue.slice(-delimiter.length) !== delimiter) {
    return null;
  }

  var content = trimmedValue.slice(delimiter.length, -delimiter.length);
  for (var i = 0; i < content.length; i++) {
    if (content[i] === "\\") {
      if (i + 1 >= content.length) {
        return null;
      }
      i++;
    } else if (delimiter.length === 1 && content[i] === delimiter ||
               delimiter.length === 3 && content.slice(i, i + 3) === delimiter) {
      return null;
    }
  }

  return { literal: trimmedValue, value: content };
}

function formatDictionaryToken(value) {
  var trimmedValue = value.trim();
  if (!trimmedValue) {
    return null;
  }

  if (/^[+-]?\d+$/.test(trimmedValue) ||
      /^[+-]?(?:(?:\d+\.\d*|\.\d+)(?:e[+-]?\d+)?|\d+e[+-]?\d+)$/i.test(trimmedValue) ||
      /^(None|True|False)$/.test(trimmedValue) ||
      getPythonStringLiteral(trimmedValue) !== null ||
      ((trimmedValue[0] === "(" && trimmedValue[trimmedValue.length - 1] === ")") ||
       (trimmedValue[0] === "[" && trimmedValue[trimmedValue.length - 1] === "]") ||
       (trimmedValue[0] === "{" && trimmedValue[trimmedValue.length - 1] === "}"))) {
    return trimmedValue;
  }

  return null;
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

function findUndefinedName(value) {
  for (var i = 0; i < value.length; i++) {
    var character = value[i];

    if (character === "'" || character === '"') {
      var delimiter = value.slice(i, i + 3);
      if (delimiter !== "'''" && delimiter !== '"""') {
        delimiter = character;
      }

      i += delimiter.length;
      while (i < value.length) {
        if (value[i] === "\\") {
          i += 2;
        } else if (value.slice(i, i + delimiter.length) === delimiter) {
          i += delimiter.length - 1;
          break;
        } else {
          i++;
        }
      }
      continue;
    }

    var numberMatch = value.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
    if (numberMatch) {
      i += numberMatch[0].length - 1;
      continue;
    }

    var nameMatch = value.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
    if (nameMatch) {
      var name = nameMatch[0];
      if (name !== "True" && name !== "False" && name !== "None") {
        return name;
      }
      i += name.length - 1;
    }
  }

  return null;
}

startButton.onclick = function () {
  inputValue = input.value;
  if (inputValue.trim().length === 0) {
    alert("Please enter a value.");
    return;
  }

  if (/[%^&!@#$*]/.test(inputValue)) {
    alert("Invalid input: special characters % ^ & ! @ # $ * are not allowed.");
    return;
  }

  var trimmedValue = inputValue.trim();
  var dictionaryLiteral = getDictionaryLiteral(trimmedValue);
  if (hasTopLevelSeparator(trimmedValue, ":") &&
      trimmedValue[0] !== "{" && dictionaryLiteral === null) {
    alert("SyntaxError: invalid syntax.");
    return;
  }

  var undefinedName = findUndefinedName(trimmedValue);
  if (undefinedName !== null) {
    alert("NameError: name '" + undefinedName + "' is not defined.");
    return;
  }

  pythonType = getPythonType(inputValue);
  if (!pythonType) {
    alert("SyntaxError: invalid syntax.");
    return;
  }

  pythonValue = pythonType === "dict"
    ? dictionaryLiteral
    : pythonType === "str" ? getPythonStringLiteral(inputValue).literal : trimmedValue;
  var stringLiteral = getPythonStringLiteral(inputValue);
  pythonDisplayValue = pythonType === "str" ? stringLiteral.value : pythonValue;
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
    document.getElementById("r2").textContent = pythonDisplayValue;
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
