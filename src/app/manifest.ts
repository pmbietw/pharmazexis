import { MetadataRoute } from 'next'
 
/**
 * PWA Manifest for Android/iOS App experience.
 * This makes the website installable as an application.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Zexiss Pharma ERP',
    short_name: 'Zexiss',
    description: 'Market Winner ERP for Zexiss Pharma',
    start_url: '/admin',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#3052E5',
    icons: [
      {
        src: 'https://picsum.photos/seed/zexiss/192/192',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable'
      },
      {
        src: 'https://picsum.photos/seed/zexiss/512/512',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any'
      },
    ],
  }
}
