import bcrypt from 'bcryptjs';
import { Socket } from 'socket.io';
import { getDb } from '../../database/db';
import {
  sendPasswordInit,
  sendPasswordReset,
} from '../../mailServer/mailServices';
import {
  createUser,
  deleteUserByEmailTest,
  findUserByEmail,
  requestPasswordReset,
  resetPasswordWithToken,
} from './Auth.services';

const Logger = console;

interface User {
  email: string;
  isActive: boolean;
}
export const onUserLogin =
  (socket: Socket | string) => async (data, ackCallBack) => {
    Logger.log(`[user/login] data_received: ${JSON.stringify(data)}`);

    const { email, password } = data;

    if (!email || !password) {
      Logger.error('Email or password missing.');
      ackCallBack({
        status: 'failure',
        error: 'Email or password missing.',
      });
      return;
    }

    try {
      const user = findUserByEmail(email);

      if (!user) {
        Logger.error('User not found.');
        ackCallBack({
          status: 'failure',
          error: 'Invalid email or password.',
        });
        return;
      }

      if (!user.isActive) {
        Logger.error(`User ${user.email} is not active.`);
        ackCallBack({
          status: 'failure',
          error: 'Your account is not activated.',
        });
        return;
      }

      if (!user.password) {
        Logger.error(`User ${user.email} has no password set.`);
        ackCallBack({
          status: 'failure',
          error: 'Invalid credentials.',
        });
        return;
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);

      if (!isPasswordValid) {
        Logger.error('Password does not match.');
        ackCallBack({
          status: 'failure',
          error: 'Invalid email or password.',
        });
        return;
      }

      Logger.log(`User ${user.email} successfully logged in.`);

      ackCallBack({
        status: 'success',
        userInfo: {
          id: user.id,
          email: user.email,
        },
      });
    } catch (error) {
      Logger.error('Database error during login.', error);
      ackCallBack({
        status: 'failure',
        error: 'Database error.',
      });
    }
  };

export const onUserLoginTest = async (data) => {
  Logger.log(`[user/login] data_received: ${JSON.stringify(data)}`);

  const { email, password } = data;

  if (!email || !password) {
    Logger.error('Email or password missing.');
    console.log({
      status: 'failure',
      error: 'Email or password missing.',
    });
    return;
  }

  try {
    const user = findUserByEmail(email);
    if (!user) {
      Logger.error('User not found.');
      console.log({
        status: 'failure',
        error: 'Invalid email or password.',
      });
      return;
    }

    if (Number(user.isActive) !== 1) {
      Logger.error(`User ${user.email} is not active.`);
      console.log({
        status: 'failure',
        error: 'Your account is not activated.',
      });
      return;
    }

    if (!user.password) {
      Logger.error(`User ${user.email} has no password set.`);
      console.log({
        status: 'failure',
        error: 'Invalid credentials.',
      });
      return;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      Logger.error('Password does not match.');
      console.log({
        status: 'failure',
        error: 'Invalid email or password.',
      });
      return;
    }

    Logger.log(`User ${user.email} successfully logged in.`);

    console.log({
      status: 'success',
      userInfo: {
        id: user.id,
        email: user.email,
      },
    });
  } catch (error) {
    Logger.error('Database error during login.', error);
    console.log({
      status: 'failure',
      error: 'Database error.',
    });
  }
};

export const onUserSignup =
  (socket: Socket | string) => async (data, ackCallBack) => {
    const { firstname, lastname, email } = data;

    Logger.log(`[user/signup] data_received: ${JSON.stringify(data)}`);

    // Vérification des champs requis
    if (!firstname || !lastname || !email) {
      Logger.error('Missing required fields: firstname, lastname, email.');
      return ackCallBack({
        status: 'failure',
        error: 'Missing required fields.',
      });
    }

    const db = getDb();

    deleteUserByEmailTest('tellimohamed91@gmail.com');
    // Vérification si l'email existe déjà dans la base de données
    const existingUser = db
      .prepare('SELECT email, isActive FROM users WHERE email = ?')
      .get(email) as User | undefined;

    if (existingUser) {
      // Si l'utilisateur existe, vérifier s'il est actif
      if (existingUser.isActive) {
        // Si le compte est actif, demander un reset de mot de passe
        Logger.log(`User ${email} already registered and active.`);
        return ackCallBack({
          status: 'failure',
          error: 'Account already exists.',
        });
      } else {
        // Si le compte existe mais n'est pas activé, renvoyer un message d'activation
        Logger.log(`User ${email} exists but is not active.`);
        const token = requestPasswordReset(email);
        const resetLink = `${
          process.env.FRONTEND_URL || 'http://localhost:3000'
        }/reset-password?token=${token}`;
        await sendPasswordInit(email, resetLink);

        return ackCallBack({
          status: 'failure',
          error: 'Account exists but not activated. Activation email sent.',
        });
      }
    }

    // Si l'email n'existe pas, créer un nouvel utilisateur
    try {
      // Créer l'utilisateur sans mot de passe (compte non activé)
      await createUser(firstname, lastname, email); // null = mot de passe non défini

      // Envoi du lien d'activation via la logique de reset password
      const token = requestPasswordReset(email);
      const resetLink = `${
        process.env.FRONTEND_URL || 'http://localhost:3000'
      }/reset-password?token=${token}`;
      await sendPasswordInit(email, resetLink);

      Logger.log(
        `User ${email} successfully registered. Activation link sent.`,
      );

      // Répondre au client
      ackCallBack({
        status: 'success',
        message: 'Signup complete. Activation email sent.',
      });
    } catch (error) {
      Logger.error(`Error during user registration: ${error.message}`);
      ackCallBack({
        status: 'failure',
        error: error.message,
      });
    }
  };

export const onUserSignupTest = async (data) => {
  const { firstname, lastname, email } = data;

  Logger.log(`[user/signup] data_received: ${JSON.stringify(data)}`);

  // Vérification des champs requis
  if (!firstname || !lastname || !email) {
    Logger.error('Missing required fields: firstname, lastname, email.');
    return console.log({
      status: 'failure',
      error: 'Missing required fields.',
    });
  }

  const db = getDb();

  // Vérification si l'email existe déjà dans la base de données
  const existingUser = db
    .prepare('SELECT email, isActive FROM users WHERE email = ?')
    .get(email) as User | undefined;

  if (existingUser) {
    // Si l'utilisateur existe, vérifier s'il est actif
    if (existingUser.isActive) {
      // Si le compte est actif, demander un reset de mot de passe
      Logger.log(`User ${email} already registered and active.`);
      return console.log({
        status: 'failure',
        error: 'Account already exists.',
      });
    } else {
      // Si le compte existe mais n'est pas activé, renvoyer un message d'activation
      Logger.log(`User ${email} exists but is not active.`);
      const token = requestPasswordReset(email);
      const resetLink = `${
        process.env.FRONTEND_URL || 'http://localhost:3000'
      }/reset-password?token=${token}`;
      await sendPasswordInit(email, resetLink);

      return console.log({
        status: 'failure',
        error: 'Account exists but not activated. Activation email sent.',
      });
    }
  }

  // Si l'email n'existe pas, créer un nouvel utilisateur
  try {
    // Créer l'utilisateur sans mot de passe (compte non activé)
    await createUser(firstname, lastname, email); // null = mot de passe non défini

    // Envoi du lien d'activation via la logique de reset password
    const token = requestPasswordReset(email);
    const resetLink = `${
      process.env.FRONTEND_URL || 'http://localhost:3000'
    }/reset-password?token=${token}`;
    await sendPasswordInit(email, resetLink);

    Logger.log(`User ${email} successfully registered. Activation link sent.`);

    // Répondre au client
    console.log({
      status: 'success',
      message: 'Signup complete. Activation email sent.',
    });
  } catch (error) {
    Logger.error(`Error during user registration: ${error.message}`);
    console.log({
      status: 'failure',
      error: error.message,
    });
  }
};

export const onRequestPasswordReset =
  (socket: Socket | string) => async (email: string, ackCallBack) => {
    Logger.log(
      `[user/request-password-reset] data_received: ${JSON.stringify(email)}`,
    );

    const db = getDb();
    const user = db
      .prepare('SELECT isActive FROM users WHERE email = ?')
      .get(email) as { isActive: number } | undefined;

    if (!user) {
      ackCallBack({
        status: 'failure',
        error: 'User not found.',
      });
      return;
    }

    const token = requestPasswordReset(email); // suppose que ça enregistre aussi dans la DB

    if (!token) {
      ackCallBack({
        status: 'failure',
        error: 'Failed to generate reset token.',
      });
      return;
    }

    const resetLink = `${
      process.env.FRONTEND_URL || 'http://localhost:3000'
    }/reset-password?token=${token}`;

    try {
      if (Number(user.isActive) === 1) {
        await sendPasswordReset(email, resetLink);
        Logger.log(`Reset token sent to ${email}: ${token}`);
      } else {
        await sendPasswordInit(email, resetLink);
        Logger.log(`Init token sent to ${email}: ${token}`);
      }

      ackCallBack({
        status: 'success',
        message: 'Reset link sent to your email if it exists.',
      });
    } catch (err) {
      Logger.error(`Failed to send reset/init email to ${email}`, err);
      ackCallBack({
        status: 'failure',
        error: 'Failed to send reset/init email.',
      });
    }
  };

export const onResetPassword =
  (socket: Socket | string) =>
  async (token: string, newPassword: string, ackCallBack) => {
    Logger.log(`[user/reset-password] data_received: ${JSON.stringify(token)}`);

    const success = await resetPasswordWithToken(token, newPassword);

    if (!success) {
      ackCallBack({
        status: 'failure',
        error: 'Invalid or expired token.',
      });
      return;
    }

    ackCallBack({
      status: 'success',
      message: 'Password updated successfully.',
    });
  };

export const onRequestPasswordResetTest = async (email: string) => {
  Logger.log(
    `[user/request-password-reset] data_received: ${JSON.stringify(email)}`,
  );

  const db = getDb();
  const user = db
    .prepare('SELECT isActive FROM users WHERE email = ?')
    .get(email) as { isActive: number } | undefined;

  if (!user) {
    console.log({
      status: 'failure',
      error: 'User not found.',
    });
    return;
  }

  const token = requestPasswordReset(email);
  if (!token) {
    console.log({
      status: 'failure',
      error: 'Failed to generate reset token.',
    });
    return;
  }

  const resetLink = `${
    process.env.FRONTEND_URL || 'http://localhost:3000'
  }/reset-password?token=${token}`;

  try {
    if (Number(user.isActive) === 1) {
      await sendPasswordReset(email, resetLink);
      Logger.log(`Reset token sent to ${email}: ${token}`);
    } else {
      await sendPasswordInit(email, resetLink);
      Logger.log(`Init token sent to ${email}: ${token}`);
    }

    console.log({
      status: 'success',
      message: 'Reset link sent to your email if it exists.',
    });
    return token;
  } catch (err) {
    Logger.error(`Failed to send reset/init email to ${email}`, err);
    console.log({
      status: 'failure',
      error: 'Failed to send reset/init email.',
    });
  }
};

export const onResetPasswordTest = async (
  token: string,
  newPassword: string,
) => {
  Logger.log(`[user/reset-password] data_received: ${JSON.stringify(token)}`);

  const success = await resetPasswordWithToken(token, newPassword);

  if (!success) {
    console.log({
      status: 'failure',
      error: 'Invalid or expired token.',
    });
    return;
  }

  console.log({
    status: 'success',
    message: 'Password updated successfully.',
  });
};
