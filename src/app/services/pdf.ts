import { Injectable, inject } from '@angular/core';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { FirebaseService } from './firebase';
import { BmiService } from './bmi';

@Injectable({
  providedIn: 'root'
})
export class PdfService {
  private firebaseService = inject(FirebaseService);
  private bmiService = inject(BmiService);

  async generateHealthReport(): Promise<void> {
    const user = this.firebaseService.getCurrentUser();
    if (!user) return;

    const userData = await this.firebaseService.getUserData(user.uid);
    const bmiRecords = await this.firebaseService.getBMIRecords(user.uid);

    if (!userData || bmiRecords.length === 0) {
      throw new Error('No data available for report generation');
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Add background watermark
    this.addWatermark(doc, pageWidth, pageHeight);

    // Add header
    this.addHeader(doc, pageWidth);

    // Add user info in table
    this.addUserInfoTable(doc, userData);

    // Add BMI summary table - FIXED: Use the same method as Progress page
    this.addBMITable(doc, bmiRecords);

    // Add health recommendations
    this.addRecommendations(doc, bmiRecords[0], pageWidth);

    // Add footer
    this.addFooter(doc, pageWidth, pageHeight);

    // Save PDF
    const fileName = `SmartHealthReport-${userData['name'] || 'User'}-${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);
  }

  private addWatermark(doc: jsPDF, pageWidth: number, pageHeight: number) {
    doc.setFontSize(80);
    doc.setTextColor(220, 220, 220);
    doc.text('Smart BMI Tracker', pageWidth / 2, pageHeight / 2, {
      angle: 45,
      align: 'center'
    });
  }

  private addHeader(doc: jsPDF, pageWidth: number) {
    // Blue gradient-like top bar
    doc.setFillColor(74, 144, 226);
    doc.rect(0, 0, pageWidth, 20, 'F');

    // Title
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text('Smart BMI Tracker - Health Report', pageWidth / 2, 13, { align: 'center' });

    // Subtitle
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, pageWidth - 50, 30);
  }

  private addUserInfoTable(doc: jsPDF, userData: any) {
    const userInfo = [
      ['Name', userData['name'] || 'Not provided'],
      ['Email', userData['email'] || 'Not provided'],
      ['Age', userData['age'] ? `${userData['age']} years` : 'Not provided'],
      ['Gender', userData['gender'] || 'Not provided'],
      ['Height', userData['height'] ? `${userData['height']} cm` : 'Not provided'],
      ['Weight', userData['weight'] ? `${userData['weight']} kg` : 'Not provided']
    ];

    autoTable(doc, {
      head: [['Personal Information', 'Details']],
      body: userInfo,
      startY: 40,
      theme: 'striped',
      headStyles: {
        fillColor: [74, 144, 226],
        textColor: 255,
        fontSize: 11
      },
      bodyStyles: {
        textColor: [51, 51, 51],
        fontSize: 10
      },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      margin: { left: 20, right: 20 }
    });
  }

  private addBMITable(doc: jsPDF, bmiRecords: any[]) {
    // FIXED: Use the exact same method as in Progress page
    const data = bmiRecords.map((r, i) => {
      let dateStr = 'N/A';
      
      try {
        // Use the same approach as in your Progress page
        if (r.timestamp) {
          // Try the same method used in Progress page template (Angular date pipe equivalent)
          const date = new Date(r.timestamp);
          if (!isNaN(date.getTime())) {
            dateStr = date.toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            });
          } else {
            // If direct Date conversion fails, try Firestore timestamp formats
            if (r.timestamp.toDate && typeof r.timestamp.toDate === 'function') {
              dateStr = r.timestamp.toDate().toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
              });
            } else if (r.timestamp.seconds) {
              dateStr = new Date(r.timestamp.seconds * 1000).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
              });
            }
          }
        }
      } catch (error) {
        console.error('Error converting date:', error);
      }

      return [
        i + 1,
        dateStr,
        (r.bmi || 0).toFixed(1),
        r.category || 'Unknown',
        r.healthRisk || 'Not specified'
      ];
    });

    autoTable(doc, {
      head: [['#', 'Date', 'BMI', 'Category', 'Health Risk']],
      body: data,
      startY: (doc as any).lastAutoTable.finalY + 10,
      theme: 'grid',
      headStyles: {
        fillColor: [80, 227, 194],
        textColor: 0,
        fontSize: 11
      },
      bodyStyles: {
        textColor: [51, 51, 51],
        fontSize: 10
      },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      margin: { left: 20, right: 20 }
    });
  }

  private addRecommendations(doc: jsPDF, latestRecord: any, pageWidth: number) {
    const y = (doc as any).lastAutoTable.finalY + 20;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(74, 144, 226);
    doc.text('Health Recommendations', 20, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(51, 51, 51);

    const recommendation = latestRecord.recommendation || 
      'Maintain a balanced diet, stay hydrated, exercise regularly, and get adequate rest.';
    
    const text = doc.splitTextToSize(recommendation, pageWidth - 40);
    doc.text(text, 20, y + 10, { align: 'justify' });

    const tipsY = y + text.length * 5 + 15;

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(74, 144, 226);
    doc.text('General Health Tips:', 20, tipsY);

    doc.setFont('helvetica', 'normal');
    const tips = [
      '• Stay hydrated by drinking plenty of water',
      '• Include fruits and vegetables in your diet',
      '• Exercise at least 30 minutes a day',
      '• Sleep 7–8 hours per night',
      '• Avoid smoking and excessive alcohol consumption'
    ];
    tips.forEach((tip, index) => doc.text(tip, 25, tipsY + 10 + index * 6));
  }

  private addFooter(doc: jsPDF, pageWidth: number, pageHeight: number) {
    const footerY = pageHeight - 20;
    doc.setDrawColor(200, 200, 200);
    doc.line(20, footerY - 5, pageWidth - 20, footerY - 5);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(120, 120, 120);
    doc.text('Generated by Smart BMI Tracker App | © 2025 HealthTech Labs', pageWidth / 2, footerY, {
      align: 'center'
    });
  }

  
}