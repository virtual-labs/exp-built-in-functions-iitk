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

  return getPythonStringLiteral(trimmedValue) === null ? "" : "str";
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

function hasForbiddenUnquotedCharacter(value) {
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

    if (/[%^&!@#$*]/.test(character)) {
      return true;
    }
  }

  return false;
}

startButton.onclick = function () {
  inputValue = input.value;
  if (inputValue.trim().length === 0) {
    alert("Please enter a value.");
    return;
  }

  if (hasForbiddenUnquotedCharacter(inputValue)) {
    alert("Invalid input: special characters % ^ & ! @ # $ * are not allowed.");
    return;
  }

  var trimmedValue = inputValue.trim();
  pythonType = getPythonType(inputValue);
  if (!pythonType) {
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(trimmedValue) &&
        trimmedValue !== "True" && trimmedValue !== "False" && trimmedValue !== "None") {
      alert("NameError: name '" + trimmedValue + "' is not defined.");
    } else {
      alert("Only integers, floats, and quoted strings are allowed.");
    }
    return;
  }

  var stringLiteral = getPythonStringLiteral(inputValue);
  pythonValue = pythonType === "str" ? stringLiteral.literal : trimmedValue;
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
