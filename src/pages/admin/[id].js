import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminLayout from '../../components/AdminLayout';
import AnnouncementForm from '../../components/AnnouncementForm';
import { api } from '../../lib/api';
import styles from '../../styles/Admin.module.css';
import page from '../../styles/FormPage.module.css';

function EditPost() {
  const router = useRouter();
  const { id } = router.query;
  const [post, setPost] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!router.isReady) return;
    api(`/posts/get.php?id=${encodeURIComponent(id)}`).then((res) => {
      if (!res.ok) setError(res.data.error || 'Could not load this announcement.');
      else if (!res.data.post.mine) setError('You can only edit announcements you posted.');
      else setPost(res.data.post);
    });
  }, [router.isReady, id]);

  async function handleSubmit(values) {
    const res = await api('/posts/update.php', { method: 'PUT', body: { ...values, id: Number(id) } });
    if (res.ok) router.push('/admin');
    return res;
  }

  if (error) {
    return (
      <>
        <div className={styles.alert} role="alert">{error}</div>
        <Link href="/admin" className={styles.secondary}>Back to announcements</Link>
      </>
    );
  }
  if (!post) return <div className={styles.loading}>Loading announcement...</div>;

  return (
    <div className={page.center}>
      <div className={`${styles.head} ${page.title}`}>
        <div>
          <h1>Edit announcement</h1>
          <p>Changes show up for students right away.</p>
        </div>
      </div>
      <AnnouncementForm
        initial={{
          title: post.title,
          category: post.category,
          content: post.content,
          link_url: post.link_url || '',
          due_date: post.due_date || '',
          images: post.images || [],
        }}
        submitLabel="Save changes"
        onSubmit={handleSubmit}
      />
    </div>
  );
}

export default function EditPostPage() {
  return <AdminLayout><EditPost /></AdminLayout>;
}