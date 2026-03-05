const fileInputs = document.querySelectorAll('.file-control input[type="file"]');

fileInputs.forEach((input) => {
  const fileNameElement = input.parentElement.querySelector("[data-file-name]");
  if (!fileNameElement) {
    return;
  }

  input.addEventListener("change", () => {
    const selectedName = input.files && input.files[0] ? input.files[0].name : "Choose image...";
    fileNameElement.textContent = selectedName;
  });
});

const deleteButtons = document.querySelectorAll(".delete-note-btn");
deleteButtons.forEach((button) => {
  button.addEventListener("click", (event) => {
    const shouldDelete = window.confirm("Delete this note?");
    if (!shouldDelete) {
      event.preventDefault();
    }
  });
});

const flashes = document.querySelectorAll(".flash");
flashes.forEach((flash) => {
  setTimeout(() => {
    flash.style.opacity = "0";
    flash.style.transform = "translateY(-2px)";
    flash.style.transition = "opacity 0.25s ease, transform 0.25s ease";
    setTimeout(() => flash.remove(), 280);
  }, 4500);
});
