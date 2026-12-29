// Keep the existing identifier for compatibility with earlier speaking submissions.
const field = id => document.getElementById(id).value.trim();
const phone = () => field('whatsapp-number').replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) - (digit.charCodeAt(0) >= 0x06F0 ? 0x06F0 : 0x0660)));
export function validContact() {
  const number = phone();
  const digits = number.replace(/\D/g, '');
  return Boolean(field('student-id')) && /^\+?[\d\s().-]+$/.test(number) && digits.length >= 7 && digits.length <= 15;
}
export function contactDetails() {
  const name = field('student-id');
  return {student_identifier: name, student_name: name, whatsapp_number: phone()};
}
