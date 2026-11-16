import Head from 'next/head';
import { Bricolage_Grotesque, Instrument_Sans } from 'next/font/google';
import '../styles/globals.css';

const display = Bricolage_Grotesque({ subsets: ['latin'] });
const body = Instrument_Sans({ subsets: ['latin'] });

export default function App({ Component, pageProps }) {
  return (
    <>
      <Head>
        <title>Class Bulletin</title>
        <meta name="description" content="A department announcement platform" />
      </Head>
      <style jsx global>{`
        :root {
          --font-display: ${display.style.fontFamily};
          --font-body: ${body.style.fontFamily};
        }
      `}</style>
      <Component {...pageProps} />
    </>
  );
}