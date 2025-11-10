import { Component } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { addIcons } from 'ionicons';
import { arrowForwardOutline,checkmarkCircle} from 'ionicons/icons';


@Component({
  selector: 'app-landing',
  templateUrl: './landing.page.html',
  styleUrls: ['./landing.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, RouterModule]
})
export class LandingPage {
  constructor() {
     addIcons({
      arrowForwardOutline,
      checkmarkCircle
    });
  }
}