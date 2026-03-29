import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, TextInput, Modal, ActivityIndicator, Alert, TextInputProps, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from '../../firebaseConfig';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup
} from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { styles } from '../styles';

// --- Types ---
interface AuthModalProps {
  visible: boolean;
  onClose: () => void;
  onLoginSuccess: (user: UserData) => void;
}

export interface UserData {
  uid?: string;
  email: string | null;
  displayName: string | null;
  photoURL?: string | null;
  createdAt?: string;
  [key: string]: any;
}

// --- Utils ---
const getErrorMessage = (errorCode: string): string => {
  const errorMap: Record<string, string> = {
    'auth/email-already-in-use': 'Email này đã được sử dụng.',
    'auth/invalid-email': 'Email không hợp lệ.',
    'auth/wrong-password': 'Sai tài khoản hoặc mật khẩu.',
    'auth/user-not-found': 'Sai tài khoản hoặc mật khẩu.',
    'auth/invalid-credential': 'Sai tài khoản hoặc mật khẩu.',
    'auth/weak-password': 'Mật khẩu quá yếu (cần tối thiểu 6 ký tự).',
    'auth/missing-email': 'Vui lòng cung cấp email hợp lệ.',
    'auth/too-many-requests': 'Đăng nhập thất bại quá nhiều lần. Bạn hãy thử lại sau.',
  };
  return errorMap[errorCode] || '';
};

// --- Components ---
const AuthInput = ({
  icon,
  ...rest
}: TextInputProps & { icon: keyof typeof Ionicons.glyphMap }) => (
  <View style={styles.inputWrapper}>
    <TextInput
      placeholderTextColor="#A0A4AB"
      style={[styles.modalInput, { outlineStyle: 'none' } as any]}
      {...rest}
    />
    <Ionicons name={icon} size={20} color="#6E7480" />
  </View>
);

const AuthModal: React.FC<AuthModalProps> = ({ visible, onClose, onLoginSuccess }) => {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [isForgotPasswordMode, setIsForgotPasswordMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');

  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setName('');
    setConfirmPassword('');
    setSuccessMessage('');
    setErrorMessage('');
    setIsForgotPasswordMode(false);
  };

  const closeModal = () => {
    resetForm();
    onClose();
  };

  const validateInput = (): boolean => {
    setErrorMessage('');
    const formattedEmail = email.trim();
    if (!formattedEmail || !password.trim()) {
      setErrorMessage('Vui lòng nhập đầy đủ Email và Mật khẩu.');
      return false;
    }
    if (isRegisterMode) {
      if (!name.trim()) {
        setErrorMessage('Vui lòng nhập tên của bạn.');
        return false;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Mật khẩu xác nhận không khớp.');
        return false;
      }
    }
    return true;
  };

  const handleRegister = async (): Promise<UserData> => {
    const formattedEmail = email.trim();
    const userCredential = await createUserWithEmailAndPassword(auth, formattedEmail, password);
    const user = userCredential.user;

    const userData: UserData = {
      displayName: name,
      email: formattedEmail,
      uid: user.uid,
      createdAt: new Date().toISOString(),
    };

    await setDoc(doc(db, 'users', user.uid), userData);
    setSuccessMessage(`Chào mừng ${name} đã gia nhập!`);
    return userData;
  };

  const handleLogin = async (): Promise<UserData> => {
    const formattedEmail = email.trim();
    const userCredential = await signInWithEmailAndPassword(auth, formattedEmail, password);
    const user = userCredential.user;

    const userDoc = await getDoc(doc(db, 'users', user.uid));
    let finalUserData: UserData;

    if (userDoc.exists()) {
      finalUserData = { uid: user.uid, ...userDoc.data() } as UserData;
    } else {
      finalUserData = {
        uid: user.uid,
        displayName: user.email?.split('@')[0] || 'User',
        email: user.email
      };
    }

    setSuccessMessage('Đăng nhập thành công!');
    return finalUserData;
  };

  const handleAuth = async () => {
    if (!validateInput()) return;

    setLoading(true);
    setErrorMessage('');
    try {
      const userData = isRegisterMode
        ? await handleRegister()
        : await handleLogin();

      setTimeout(() => {
        onLoginSuccess(userData);
        closeModal();
      }, 1500);
    } catch (error: any) {
      console.log('Auth Error:', error);
      const msg = getErrorMessage(error?.code || '');
      setErrorMessage(msg || 'Sai tài khoản hoặc mật khẩu.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      const userDoc = await getDoc(doc(db, 'users', user.uid));
      let finalUserData: UserData = {
        uid: user.uid,
        displayName: user.displayName || 'Google User',
        email: user.email,
        photoURL: user.photoURL,
        createdAt: new Date().toISOString()
      };

      if (!userDoc.exists()) {
        await setDoc(doc(db, 'users', user.uid), finalUserData);
      } else {
        finalUserData = { ...userDoc.data(), uid: user.uid } as UserData;
      }

      setSuccessMessage(`Chào mừng ${finalUserData.displayName}!`);
      setTimeout(() => {
        onLoginSuccess(finalUserData);
        closeModal();
      }, 1500);

    } catch (error: any) {
      console.log('Google Auth Error:', error);
      if (error.code === 'auth/popup-blocked') {
        setErrorMessage('🔴 Trình duyệt chặn Popup. Bạn hãy mở khóa Pop-up ở góc phải thanh địa chỉ nhé!');
      } else if (error.code === 'auth/operation-not-allowed') {
        setErrorMessage('🔴 Google Auth chưa được bật trên Firebase Console.');
      } else {
        setErrorMessage('Đăng nhập Google thất bại: ' + error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const formattedEmail = email.trim();
    if (!formattedEmail) {
      setErrorMessage('Vui lòng nhập email của bạn.');
      return;
    }
    setLoading(true);
    setErrorMessage('');
    try {
      await sendPasswordResetEmail(auth, formattedEmail);
      setSuccessMessage('Đã gửi email khôi phục! Bạn hãy kiểm tra hộp thư (cả mục Spam nhé).');
      // Chờ 5 giây để người dùng đọc thông báo trước khi quay lại màn hình Login
      setTimeout(() => {
        setIsForgotPasswordMode(false);
        setSuccessMessage('');
      }, 5000);
    } catch (error: any) {
      setErrorMessage(getErrorMessage(error?.code || '') || 'Không gửi được email.');
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsRegisterMode((prev) => !prev);
    setIsForgotPasswordMode(false);
    resetForm();
  };

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={closeModal}
    >
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalOverlay}
      >
          <View style={styles.modalContent}>
            <TouchableOpacity style={styles.closeModalBtn} onPress={closeModal}>
              <Ionicons name="close" size={24} color="#FFF" />
            </TouchableOpacity>

          <Text style={styles.modalTitle}>
            {isForgotPasswordMode ? 'Forgot Password / Lấy lại Mật khẩu' : isRegisterMode ? 'Register / Sign Up' : 'Login / Sign In'}
          </Text>

          {errorMessage ? (
            <View style={inlineStyles.errorContainer}>
              <Ionicons name="alert-circle" size={18} color="#f44336" style={{ marginRight: 6 }} />
              <Text style={inlineStyles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {successMessage ? (
            <View style={inlineStyles.successContainer}>
              <Ionicons name="checkmark-circle" size={40} color="#4CAF50" style={inlineStyles.successIcon} />
              <Text style={inlineStyles.successText}>{successMessage}</Text>
            </View>
          ) : isForgotPasswordMode ? (
            <>
              <Text style={{ color: '#A0A4AB', marginBottom: 20, textAlign: 'center' }}>
                Nhập email của bạn để đặt lại mật khẩu.
              </Text>
              <AuthInput
                icon="mail-outline"
                placeholder="Enter Your Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={[styles.modalSubmitBtn, loading && inlineStyles.disabledBtn]}
                onPress={handleForgotPassword}
                disabled={loading}
              >
                {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.modalSubmitText}>Gửi Email Đặt Lại</Text>}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setIsForgotPasswordMode(false)}>
                <Text style={styles.switchAuthText}>Quay lại <Text style={inlineStyles.highlightText}>Đăng nhập</Text></Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              {isRegisterMode && (
                <AuthInput icon="person-outline" placeholder="Enter Your Name" value={name} onChangeText={setName} />
              )}

              <AuthInput
                icon="mail-outline"
                placeholder="Enter Your Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
              />

              <AuthInput
                icon="lock-closed-outline"
                placeholder="Enter Password"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />

              {isRegisterMode && (
                <AuthInput icon="lock-closed-outline" placeholder="Confirm Password" secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword} />
              )}

              {!isRegisterMode && (
                <TouchableOpacity onPress={() => {
                  setIsForgotPasswordMode(true);
                  setErrorMessage('');
                  }}>
                  <Text style={{ color: '#A0A4AB', marginTop: 10, alignSelf: 'flex-end', fontSize: 13 }}>Quên mật khẩu?</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.modalSubmitBtn, loading && inlineStyles.disabledBtn, { marginTop: 20 }]}
                onPress={handleAuth}
                disabled={loading}
              >
                {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.modalSubmitText}>{isRegisterMode ? 'Register Now' : 'Login Now'}</Text>}
              </TouchableOpacity>

              {!isRegisterMode && (
                <>
                  <View style={inlineStyles.dividerContainer}><View style={inlineStyles.dividerLine} /><Text style={inlineStyles.dividerText}>OR</Text><View style={inlineStyles.dividerLine} /></View>
                  <TouchableOpacity
                    style={[styles.modalSubmitBtn, { backgroundColor: '#FFF', marginTop: 15, flexDirection: 'row' }]}
                    onPress={handleGoogleLogin}
                    disabled={loading}
                  >
                    <Ionicons name="logo-google" size={20} color="#EA4335" style={{ marginRight: 10 }} />
                    <Text style={[styles.modalSubmitText, { color: '#000' }]}>Sign in with Google</Text>
                  </TouchableOpacity>
                </>
              )}

              <TouchableOpacity onPress={toggleMode}>
                <Text style={styles.switchAuthText}>
                  {isRegisterMode ? 'Already Have An Account? ' : "Don't have an account? "}
                  <Text style={inlineStyles.highlightText}>{isRegisterMode ? 'Login Here' : 'Register Here'}</Text>
                </Text>
              </TouchableOpacity>
            </>
          )}
          </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const inlineStyles = {
  successContainer: { backgroundColor: 'rgba(76, 175, 80, 0.2)', padding: 15, borderRadius: 8, marginBottom: 20, alignItems: 'center' as const, borderColor: '#4CAF50', borderWidth: 1 },
  successIcon: { marginBottom: 10 },
  successText: { color: '#4CAF50', fontWeight: 'bold' as const, fontSize: 16 },
  errorContainer: { backgroundColor: 'rgba(244, 67, 54, 0.1)', padding: 10, borderRadius: 8, marginBottom: 15, flexDirection: 'row' as const, alignItems: 'center' as const, borderColor: '#f44336', borderWidth: 1 },
  errorText: { color: '#f44336', fontWeight: 'bold' as const, fontSize: 14, flexShrink: 1 },
  disabledBtn: { opacity: 0.7 },
  highlightText: { color: '#FFF', fontWeight: 'bold' as const },
  dividerContainer: { flexDirection: 'row' as const, alignItems: 'center' as const, marginVertical: 15 },
  dividerLine: { flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.1)' },
  dividerText: { color: '#6E7480', paddingHorizontal: 10, fontSize: 12 }
};

export default AuthModal;
