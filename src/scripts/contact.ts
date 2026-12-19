import { contactSchema } from '../lib/contact-schema';

const form = document.querySelector<HTMLFormElement>('.contact-form');
if (form) {
  const submit = form.querySelector<HTMLButtonElement>(
    'button[type="submit"]',
  )!;
  const status = form.querySelector<HTMLElement>('.form-status')!;
  form.noValidate = true;
  submit.disabled = false;
  form.addEventListener('submit', (event) => {
    form.querySelectorAll('.field-error').forEach((element) => {
      element.textContent = '';
    });
    form
      .querySelectorAll('[aria-invalid]')
      .forEach((element) => element.removeAttribute('aria-invalid'));
    status.textContent = '';
    const fields = new FormData(form);
    if (fields.has('_honey')) {
      fields.set('website', fields.get('_honey')!);
      fields.delete('_honey');
    }
    const result = contactSchema.safeParse(Object.fromEntries(fields));
    if (!result.success) {
      event.preventDefault();
      let first: HTMLElement | null = null;
      result.error.issues.forEach((issue) => {
        const name = String(issue.path[0]);
        const input = form.elements.namedItem(name);
        const error = document.getElementById(`${name}-error`);
        if (error) error.textContent = issue.message;
        if (input instanceof HTMLElement && name !== 'website') {
          input.setAttribute('aria-invalid', 'true');
          first ??= input;
        }
      });
      status.textContent = 'Please check the highlighted fields.';
      (first as HTMLElement | null)?.focus();
    } else if (!form.getAttribute('action')) {
      event.preventDefault();
      status.textContent =
        'Booking enquiries are currently unavailable. Please try again later.';
    }
  });
}
