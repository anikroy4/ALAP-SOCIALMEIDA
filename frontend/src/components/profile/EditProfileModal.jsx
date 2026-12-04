import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { updateUserProfile } from '../../store/slices/authSlice';
import { addToast } from '../../store/slices/uiSlice';
import ModalDialog from '../common/ModalDialog';

export default function EditProfileModal({ open, onClose, user, onSaved }) {
  const dispatch = useDispatch();
  const [form, setForm] = useState({
    name: '',
    username: '',
    bio: '',
    work: '',
    education: '',
    location: '',
    hometown: '',
    website: '',
    relationship: '',
    birthday: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user && open) {
      setForm({
        name: user.name || '',
        username: user.username || '',
        bio: user.bio || '',
        work: user.work || '',
        education: user.education || '',
        location: user.location || '',
        hometown: user.hometown || '',
        website: user.website || '',
        relationship: user.relationship || '',
        birthday: user.birthday ? new Date(user.birthday).toISOString().slice(0, 10) : '',
      });
    }
  }, [user, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await dispatch(updateUserProfile(form));
    setSaving(false);
    if (updateUserProfile.fulfilled.match(res)) {
      dispatch(addToast('Profile updated', 'success'));
      onSaved?.(res.payload);
      onClose();
    } else {
      dispatch(addToast(res.payload || 'Update failed', 'error'));
    }
  };

  return (
    <ModalDialog open={open} onClose={onClose} title="Edit profile">
      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="ep-name" className="text-xs font-semibold text-secondary">
              Full name
            </label>
            <input
              id="ep-name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="ep-username" className="text-xs font-semibold text-secondary">
              Username
            </label>
            <input
              id="ep-username"
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="ep-bio" className="text-xs font-semibold text-secondary">
            Bio
          </label>
          <textarea
            id="ep-bio"
            rows={3}
            maxLength={300}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            placeholder="Tell people a bit about yourself..."
            className="w-full resize-none rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ['work', 'Work', 'Designer at Studio'],
            ['education', 'Education', 'University / School'],
            ['location', 'Current city', 'Dhaka, Bangladesh'],
            ['hometown', 'Hometown', 'Sylhet'],
            ['website', 'Website', 'https://...'],
          ].map(([key, label, placeholder]) => (
            <div key={key} className="space-y-1">
              <label htmlFor={`ep-${key}`} className="text-xs font-semibold text-secondary">
                {label}
              </label>
              <input
                id={`ep-${key}`}
                value={form[key]}
                placeholder={placeholder}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          ))}

          <div className="space-y-1">
            <label htmlFor="ep-rel" className="text-xs font-semibold text-secondary">
              Relationship
            </label>
            <select
              id="ep-rel"
              value={form.relationship}
              onChange={(e) => setForm({ ...form, relationship: e.target.value })}
              className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            >
              <option value="">Not specified</option>
              <option value="Single">Single</option>
              <option value="In a relationship">In a relationship</option>
              <option value="Engaged">Engaged</option>
              <option value="Married">Married</option>
              <option value="It's complicated">It's complicated</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="ep-bday" className="text-xs font-semibold text-secondary">
              Birthday
            </label>
            <input
              id="ep-bday"
              type="date"
              value={form.birthday}
              onChange={(e) => setForm({ ...form, birthday: e.target.value })}
              className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-line px-4 py-2 text-xs font-semibold text-secondary hover:bg-subtle"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-ink px-5 py-2 text-xs font-semibold text-card transition hover:opacity-90 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
