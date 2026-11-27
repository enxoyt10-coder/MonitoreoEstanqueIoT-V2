import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { auth } from '../firebase/config';

export interface AuthResult {
  success: boolean;
  user?: FirebaseUser | null;
  error?: string;
}

/**
 * Traduce códigos de error técnicos de Firebase Auth a mensajes amigables y comprensibles en español.
 */
export const getFriendlyAuthErrorMessage = (errorCode: string, rawMessage = ''): string => {
  if (errorCode.includes('requests-from-referer') || rawMessage.includes('HTTP_REFERER_BLOCKED')) {
    return 'La clave API de Firebase bloquea este dominio/origen. Revisa las restricciones de la API Key en Google Cloud Console.';
  }

  switch (errorCode) {
    case 'auth/configuration-not-found':
      return 'Firebase Authentication aún no está activado en el proyecto "bomba-a376b". Entra a Firebase Console → Authentication → Comenzar y habilita "Correo electrónico/contraseña".';
    case 'auth/operation-not-allowed':
      return 'El inicio de sesión con Correo electrónico/contraseña no está habilitado en Firebase Console (Authentication → Sign-in method).';
    case 'auth/invalid-email':
      return 'El formato del correo electrónico no es válido.';
    case 'auth/user-disabled':
      return 'Esta cuenta de usuario ha sido inhabilitada.';
    case 'auth/user-not-found':
      return 'No existe ningún usuario registrado con este correo en Firebase. Usa "Crear usuario en Firebase" primero.';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
      return 'Correo o contraseña incorrectos (o la cuenta aún no fue creada en este proyecto Firebase).';
    case 'auth/missing-password':
      return 'Por favor ingresa tu contraseña.';
    case 'auth/email-already-in-use':
      return 'Este correo ya está registrado en Firebase. Intente iniciar sesión.';
    case 'auth/weak-password':
      return 'La contraseña es muy débil. Debe tener al menos 6 caracteres.';
    case 'auth/invalid-api-key':
      return 'La API Key de Firebase configurada en src/firebase/config.ts no es válida.';
    case 'auth/unauthorized-domain':
      return 'Este dominio no está autorizado en Firebase Console (Authentication → Settings → Authorized domains).';
    case 'auth/app-not-authorized':
      return 'Esta aplicación no está autorizada para usar Firebase Authentication con esta API Key.';
    case 'auth/network-request-failed':
      return 'Error de conexión de red con los servidores de Firebase. Verifica tu acceso a internet.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos fallidos. Espera unos minutos e intenta más tarde.';
    case 'auth/admin-restricted-operation':
      return 'El registro de nuevos usuarios está restringido en la configuración de Firebase Authentication.';
    case 'auth/internal-error':
      return 'Error interno del servicio de autenticación de Firebase. Verifica que Authentication esté habilitado en Firebase Console.';
    default:
      return errorCode
        ? `Error de autenticación (${errorCode}). Verifica la configuración de Firebase.`
        : 'Ocurrió un error en la autenticación. Intente nuevamente.';
  }
};

import { saveUserToRtdb } from './auditRtdbService';

/**
 * Registra un nuevo usuario en Firebase Authentication con correo y contraseña.
 * No almacena contraseñas en texto plano (Firebase gestiona hash criptográfico seguro).
 */
export const signUpWithFirebase = async (
  name: string,
  email: string,
  pass: string
): Promise<AuthResult> => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), pass);
    if (name.trim() && userCredential.user) {
      await updateProfile(userCredential.user, {
        displayName: name.trim(),
      });
    }

    // Guardar en Firebase Realtime Database usuarios/{uid}
    if (userCredential.user) {
      await saveUserToRtdb(
        userCredential.user.uid,
        name.trim() || email.split('@')[0],
        email.trim()
      );
    }

    return { success: true, user: userCredential.user };
  } catch (err: any) {
    console.warn('[Firebase Auth Register Error]:', err?.code || err?.message);
    const friendlyMessage = getFriendlyAuthErrorMessage(err?.code || '', err?.message || '');
    return { success: false, error: friendlyMessage };
  }
};

/**
 * Inicia sesión con correo electrónico y contraseña en Firebase Authentication.
 */
export const signInWithFirebase = async (
  email: string,
  pass: string
): Promise<AuthResult> => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email.trim(), pass);
    if (userCredential.user) {
      await saveUserToRtdb(
        userCredential.user.uid,
        userCredential.user.displayName || email.split('@')[0],
        email.trim()
      );
    }
    return { success: true, user: userCredential.user };
  } catch (err: any) {
    console.warn('[Firebase Auth Login Error]:', err?.code || err?.message);
    const friendlyMessage = getFriendlyAuthErrorMessage(err?.code || '', err?.message || '');
    return { success: false, error: friendlyMessage };
  }
};

/**
 * Cierra la sesión activa en Firebase Authentication y limpia las credenciales en memoria.
 */
export const signOutFromFirebase = async (): Promise<boolean> => {
  try {
    await signOut(auth);
    return true;
  } catch (err) {
    console.error('[Firebase Auth SignOut Error]:', err);
    return false;
  }
};

/**
 * Envía correo para restablecimiento de contraseña mediante Firebase Auth.
 */
export const sendFirebasePasswordReset = async (email: string): Promise<AuthResult> => {
  try {
    await sendPasswordResetEmail(auth, email.trim());
    return { success: true };
  } catch (err: any) {
    return { success: false, error: getFriendlyAuthErrorMessage(err?.code || '', err?.message || '') };
  }
};

/**
 * Escucha cambios en el estado de autenticación (login, logout, token refresh).
 * Retorna una función de desuscripción para evitar memory leaks.
 */
export const subscribeToAuthChanges = (
  callback: (user: FirebaseUser | null) => void
): (() => void) => {
  return onAuthStateChanged(auth, callback);
};
