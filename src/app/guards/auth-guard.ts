import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { FirebaseService } from '../services/firebase';

export const AuthGuard = () => {
  const firebaseService = inject(FirebaseService);
  const router = inject(Router);

  const user = firebaseService.getCurrentUser();
  if (user) {
    return true;
  } else {
    router.navigate(['/auth']);
    return false;
  }
};