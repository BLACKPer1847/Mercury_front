import styles from './Footer.module.css';

// 备案号：ICP 已通过，公安联网备案尚未完成，先留位置
const ICP_NUMBER = '沪ICP备2026070078号';
const POLICE_RECORD = '待申请';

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
      <span>公安备案号：{POLICE_RECORD}</span>
    </footer>
  );
}

export default Footer;
