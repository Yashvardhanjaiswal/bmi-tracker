import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

@Injectable({
  providedIn: 'root'
})
export class ImageUploadService {
  private http = inject(HttpClient);

  async uploadImage(imageData: string): Promise<string> {
    const formData = new FormData();
    
    // Convert base64 to blob
    const blob = this.dataURLtoBlob(imageData);
    formData.append('image', blob);

    // ImgBB API endpoint
    const url = `https://api.imgbb.com/1/upload?key=${environment.imgbb.apiKey}`;

    try {
      const response: any = await this.http.post(url, formData).toPromise();
      
      if (response.data && response.data.url) {
        return response.data.url; // Returns the image URL
      } else {
        throw new Error('Upload failed');
      }
    } catch (error) {
      console.error('Image upload error:', error);
      throw error;
    }
  }

  private dataURLtoBlob(dataURL: string): Blob {
    const byteString = atob(dataURL.split(',')[1]);
    const mimeString = dataURL.split(',')[0].split(':')[1].split(';')[0];
    
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    
    return new Blob([ab], { type: mimeString });
  }

  async takePhoto(source: CameraSource): Promise<string> {
    try {
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: source,promptLabelHeader: source === CameraSource.Camera ? 'Take Photo' : 'Choose Photo',
        promptLabelCancel: 'Cancel',
      promptLabelPhoto: 'From Gallery',
      promptLabelPicture: 'Take Photo'
      });

      return image.dataUrl as string;
    } catch (error) {
      console.error('Camera error:', error);
      throw error;
    }
  }
}