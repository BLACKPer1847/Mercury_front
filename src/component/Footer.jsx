import styles from './Footer.module.css';

// 备案信息
const ICP_NUMBER = '沪ICP备2026070078号-1';
const POLICE_RECORD = '沪公网安备31010902101819号';
const POLICE_RECORD_URL =
  'https://beian.mps.gov.cn/#/query/webSearch?code=31010902101819';

function Footer() {
  return (
    <footer className={styles.footer}>
      <a
        href="https://beian.miit.gov.cn/"
        target="_blank"
        rel="noopener noreferrer"
      >
        {ICP_NUMBER}
      </a>
      <span className={styles.divider}>|</span>
      <a
        href={POLICE_RECORD_URL}
        target="_blank"
        rel="noopener noreferrer"
      >
        {POLICE_RECORD}
      </a>
    </footer>
  );
}

export default Footer;
