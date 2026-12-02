import { useRouter } from 'next/router';
import AdminLayout from '../../components/AdminLayout';
import AnnouncementForm from '../../components/AnnouncementForm';
import { api } from '../../lib/api';
import styles from '../../styles/Admin.module.css';

function NewPost() {
  const router = useRouter();

  async function handleSubmit(values) {
    const res = await api('/posts/create.php', { method: 'POST', body: values });
    if (res.ok) router.push('/admin');
    return res;
  }

  return (
    <>
      <div className={styles.head}>
        <div>
          <h1>New announcement</h1>
          <p>It appears on the student feed as soon as you post it.</p>
        </div>
      </div>
      <AnnouncementForm submitLabel="Post announcement" onSubmit={handleSubmit} />
    </>
  );
}

export default function NewPostPage() {
  return <AdminLayout><NewPost /></AdminLayout>;
} 