import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut,
  User 
} from 'firebase/auth';
import { sendPasswordResetEmail } from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  getDocs,
  updateDoc 
} from 'firebase/firestore';

@Injectable({
  providedIn: 'root'
})
export class FirebaseService {
  private app = initializeApp(environment.firebase);
  private auth = getAuth(this.app);
  private firestore = getFirestore(this.app);

  // Authentication Methods
  async signUp(email: string, password: string, userData: any) {
    const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
    await this.saveUserData(userCredential.user.uid, userData);
    return userCredential;
  }

  async signIn(email: string, password: string) {
    return await signInWithEmailAndPassword(this.auth, email, password);
  }

  async signOut() {
    return await signOut(this.auth);
  }
  async sendPasswordResetEmail(email: string) {
  return await sendPasswordResetEmail(this.auth, email);
}

  getCurrentUser(): User | null {
    return this.auth.currentUser;
  }

  // Firestore Methods
  async saveUserData(uid: string, userData: any) {
    const userRef = doc(this.firestore, 'users', uid);
    await setDoc(userRef, {
      ...userData,
      createdAt: new Date(),
      updatedAt: new Date()
    });
  }

  async getUserData(uid: string) {
    const userRef = doc(this.firestore, 'users', uid);
    const userSnap = await getDoc(userRef);
    return userSnap.exists() ? userSnap.data() : null;
  }

  async saveBMIRecord(uid: string, bmiData: any) {
    const bmiRef = collection(this.firestore, 'users', uid, 'bmiRecords');
    return await addDoc(bmiRef, {
      ...bmiData,
      date: new Date(),
      timestamp: new Date().getTime()
    });
  }

  async getBMIRecords(uid: string) {
    const bmiRef = collection(this.firestore, 'users', uid, 'bmiRecords');
    const q = query(bmiRef, orderBy('timestamp', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }
}