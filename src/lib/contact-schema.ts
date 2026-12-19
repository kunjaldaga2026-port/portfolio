import { z } from 'zod';

export const contactSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, 'Enter your name.')
    .max(100, 'Use 100 characters or fewer.'),
  email: z.email('Enter a valid email address.').max(254),
  company: z.string().trim().max(150, 'Use 150 characters or fewer.'),
  projectType: z.enum(
    ['commercial', 'fashion', 'beauty', 'corporate', 'other'],
    { error: 'Choose a project type.' },
  ),
  date: z.union([z.literal(''), z.iso.date('Enter a valid date.')]),
  message: z
    .string()
    .trim()
    .min(10, 'Share at least 10 characters about your project.')
    .max(5000, 'Use 5,000 characters or fewer.'),
  website: z.literal('', { error: 'Unable to submit this enquiry.' }),
});

export function validEndpoint(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      !url.username &&
      !url.password &&
      (url.protocol === 'https:' ||
        (url.protocol === 'http:' &&
          ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)))
    );
  } catch {
    return false;
  }
}
