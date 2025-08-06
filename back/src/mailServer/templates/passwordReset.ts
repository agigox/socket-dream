export const passwordResetTemplate = (resetUrl: string): string => `
  <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #ffffff; background-color: #1a1a2e; padding: 20px; border-radius: 10px; max-width: 600px; margin: auto; box-shadow: 0px 4px 8px rgba(0, 0, 0, 0.2);">
    <h2 style="text-align: center; color: #00aaff;">Réinitialisation de votre mot de passe</h2>
    <p>Bonjour,</p>
    <p>Vous avez demandé à réinitialiser votre mot de passe de la plateforme Dream. Cliquez sur le lien ci-dessous pour le faire :</p>
    <div style="text-align: center; margin: 20px 0;">
      <a 
        href="${resetUrl}" 
        style="display: inline-block; padding: 10px 20px; background-color: #00aaff; color: #ffffff; text-decoration: none; border-radius: 5px; font-weight: bold;">
        Réinitialiser mon mot de passe
      </a>
    </div>
    <p>Ou copiez et collez ce lien dans votre navigateur :</p>
    <p><a href="${resetUrl}" style="color: #00aaff;">${resetUrl}</a></p>
    <p style="color: #cccccc;">Ce lien expirera dans <b>15 minutes</b>.</p>
    <footer style="margin-top: 20px; font-size: 12px; color: #aaaaaa; text-align: center; border-top: 1px solid #333; padding-top: 10px;">
      <p>Si vous n'avez pas demandé cette réinitialisation, veuillez ignorer cet email.</p>
    </footer>
  </div>
`;

export const passwordInitTemplate = (resetUrl: string): string => `
  <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #ffffff; background-color: #1a1a2e; padding: 20px; border-radius: 10px; max-width: 600px; margin: auto; box-shadow: 0px 4px 8px rgba(0, 0, 0, 0.2);">
    <h2 style="text-align: center; color: #00aaff;">Initialisation de votre mot de passe</h2>
    <p>Bonjour,</p>
    <p>Cliquez sur le lien ci-dessous pour activer votre compte Dream : </p>
    <div style="text-align: center; margin: 20px 0;">
      <a 
        href="${resetUrl}" 
        style="display: inline-block; padding: 10px 20px; background-color: #00aaff; color: #ffffff; text-decoration: none; border-radius: 5px; font-weight: bold;">
        Initialiser mon mot de passe
      </a>
    </div>
    <p>Ou copiez et collez ce lien dans votre navigateur :</p>
    <p><a href="${resetUrl}" style="color: #00aaff;">${resetUrl}</a></p>
    <p style="color: #cccccc;">Ce lien expirera dans <b>15 minutes</b>.</p>
  </div>
`;
