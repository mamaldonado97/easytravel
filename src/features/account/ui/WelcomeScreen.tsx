import { es } from '../../../shared/i18n';
import { Button, InstallBanner } from '../../../shared/ui';
import { useAccount } from '../model/AccountContext';
import { GoogleSignIn } from './GoogleSignIn';
import styles from './account.module.css';

const ICON_PATH = `${import.meta.env.BASE_URL}wayzi.svg`;

/** First screen: sign in with Google to keep trips in the cloud, or use the app on this device only. */
export function WelcomeScreen() {
  const account = useAccount();
  return (
    <main className={styles.welcome}>
      <img src={ICON_PATH} alt="" className={styles.logo} width={88} height={88} />
      <h1 className={styles.title}>{es.appName}</h1>
      <p className={styles.tagline}>{es.account.tagline}</p>
      <ul className={styles.benefits}>
        {es.account.benefits.map((benefit) => (
          <li key={benefit}>{benefit}</li>
        ))}
      </ul>
      <InstallBanner />
      <GoogleSignIn />
      <Button variant="ghost" isFullWidth onClick={account.continueWithoutAccount}>
        {es.account.continueWithoutAccount}
      </Button>
      <p className={styles.note}>{es.account.withoutAccountNote}</p>
    </main>
  );
}
