function escapeCell(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Triggers a browser download of the expenses as a CSV file. */
export function exportExpensesToCsv(expenses = [], filename = 'walora-expenses.csv') {
  const headers = ['Date', 'Category', 'Description', 'Payment Method', 'Amount'];
  const rows = expenses.map((expense) => [
    expense.date,
    expense.category?.name || 'Uncategorized',
    expense.description || '',
    expense.paymentMethod || '',
    Number(expense.amount || 0).toFixed(2),
  ]);

  const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
