import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Replace with your Firebase project config from the Firebase Console
const firebaseConfig = {
  apiKey: 'AIzaSyCXP8doW1yn0Muigqe9w37TNnY4IxtK6VQ',
  authDomain: 'split-iou.firebaseapp.com',
  projectId: 'split-iou',
  storageBucket: 'split-iou.firebasestorage.app',
  messagingSenderId: '662234934092',
  appId: '1:662234934092:web:487a3c2693bcd645b37de9',
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const db = getFirestore(app);
