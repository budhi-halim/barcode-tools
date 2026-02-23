export function dynamicPlaceholder(formatSelect, dataInput) {
  const map = {
    EAN13: "Enter 12 digits (checksum auto)",
    UPC: "Enter 11 digits (checksum auto)",
    CODE128: "Alphanumeric allowed",
    CODE39: "A-Z, 0-9, - . $ / + %",
    ITF: "Even number of digits"
  };
  dataInput.placeholder = map[formatSelect.value] || "Enter barcode data";
}

export function setupModal(modal) {
  modal.querySelectorAll("[data-close]").forEach(btn =>
    btn.addEventListener("click", () => modal.close())
  );
}

export function openModal(modal) {
  modal.showModal();
}

export function formatSpaced(value) {
  if (!value) return "";
  return value.replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim();
}