import { transporter } from './mailConfig';
import {
  passwordInitTemplate,
  passwordResetTemplate,
} from './templates/passwordReset';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

export const sendEmail = async (options: EmailOptions): Promise<void> => {
  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: options.to,
      subject: options.subject,
      html: options.html,
    });
    console.log(`Email envoyé à ${options.to}`);
  } catch (error) {
    console.error(`Erreur lors de l'envoi de l'email à ${options.to}:`, error);
  }
};

export const sendPasswordReset = async (
  to: string,
  resetLink: string,
): Promise<void> => {
  const subject = 'Réinitialisation de votre mot de passe Dream';
  const html = passwordResetTemplate(resetLink);
  await sendEmail({ to, subject, html });
};

export const sendPasswordInit = async (
  to: string,
  resetLink: string,
): Promise<void> => {
  const subject = 'Initialisation de votre mot de passe Dream';
  const html = passwordInitTemplate(resetLink);
  await sendEmail({ to, subject, html });
};
