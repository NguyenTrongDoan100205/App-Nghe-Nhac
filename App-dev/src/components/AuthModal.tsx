import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, TextInput, Modal, ActivityIndicator, Alert, TextInputProps, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from '../../firebaseConfig';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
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
  };
  return errorMap[errorCode] || 'Đã có lỗi xảy ra.';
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
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');

  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setName('');
    setConfirmPassword('');
    setSuccessMessage('');
  };

  const closeModal = () => {
    resetForm();
    onClose();
  };

  const validateInput = (): boolean => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ Email và Mật khẩu.');
      return false;
    }
    if (isRegisterMode) {
      if (!name.trim()) {
        Alert.alert('Lỗi', 'Vui lòng nhập tên của bạn.');
        return false;
      }
      if (password !== confirmPassword) {
        Alert.alert('Lỗi', 'Mật khẩu xác nhận không khớp.');
        return false;
      }
    }
    return true;
  };

  const handleRegister = async (): Promise<UserData> => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    const userData: UserData = {
      displayName: name,
      email: email,
      uid: user.uid,
      createdAt: new Date().toISOString(),
    };

    await setDoc(doc(db, 'users', user.uid), userData);
    setSuccessMessage(`Chào mừng ${name} đã gia nhập!`);
    return userData;
  };

  const handleLogin = async (): Promise<UserData> => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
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
      Alert.alert('Thất bại', getErrorMessage(error?.code || ''));
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsRegisterMode((prev) => !prev);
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
            {isRegisterMode ? 'Register / Sign Up' : 'Login / Sign In'}
          </Text>

          {successMessage ? (
            <View style={inlineStyles.successContainer}>
              <Ionicons name="checkmark-circle" size={40} color="#4CAF50" style={inlineStyles.successIcon} />
              <Text style={inlineStyles.successText}>{successMessage}</Text>
            </View>
          ) : (
            <>
              {isRegisterMode && (
                <AuthInput
                  icon="person-outline"
                  placeholder="Enter Your Name"
                  value={name}
                  onChangeText={setName}
                />
              )}

              <AuthInput
                icon="mail-outline"
                placeholder="Enter Your Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />

              <AuthInput
                icon="lock-closed-outline"
                placeholder="Enter Password"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />

              {isRegisterMode && (
                <AuthInput
                  icon="lock-closed-outline"
                  placeholder="Confirm Password"
                  secureTextEntry
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                />
              )}

              <TouchableOpacity
                style={[styles.modalSubmitBtn, loading && inlineStyles.disabledBtn]}
                onPress={handleAuth}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.modalSubmitText}>
                    {isRegisterMode ? 'Register Now' : 'Login Now'}
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity onPress={toggleMode}>
                <Text style={styles.switchAuthText}>
                  {isRegisterMode ? 'Already Have An Account? ' : "Don't have an account? "}
                  <Text style={inlineStyles.highlightText}>
                    {isRegisterMode ? 'Login Here' : 'Register Here'}
                  </Text>
                </Text>
              </TouchableOpacity>
            </>
          )}
          </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// Using inline styles for parts not in styles.js/ts to avoid modifying multiple files unnecessarily, but organized cleanly.
const inlineStyles = {
  successContainer: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    alignItems: 'center' as const,
    borderColor: '#4CAF50',
    borderWidth: 1
  },
  successIcon: { marginBottom: 10 },
  successText: { color: '#4CAF50', fontWeight: 'bold' as const, fontSize: 16 },
  disabledBtn: { opacity: 0.7 },
  highlightText: { color: '#FFF', fontWeight: 'bold' as const }
};

export default AuthModal;
