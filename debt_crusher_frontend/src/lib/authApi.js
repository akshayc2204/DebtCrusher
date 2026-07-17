import { readMe, registerUser, updateMe, uploadFiles } from '@directus/sdk';
import { DIRECTUS_URL, directus } from './directus';

const USER_FIELDS = ['id', 'first_name', 'last_name', 'email', 'description', 'status', 'avatar', 'monthly_income'];

export function getAssetUrl(assetId) {
  if (!assetId) return '';
  const id = typeof assetId === 'object' ? assetId.id : assetId;
  return id ? `${DIRECTUS_URL}/assets/${id}` : '';
}

function splitName(fullName) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return {
    first_name: parts[0] || '',
    last_name: parts.slice(1).join(' ') || '',
  };
}

export async function getCurrentUser() {
  const token = await directus.getToken();
  if (!token) return null;

  try {
    return await directus.request(readMe({ fields: USER_FIELDS }));
  } catch {
    await directus.setToken(null);
    return null;
  }
}

export async function loginUser({ email, password }) {
  await directus.login({ email, password }, { mode: 'json' });
  return directus.request(readMe({ fields: USER_FIELDS }));
}

export async function logoutUser() {
  try {
    await directus.logout({ mode: 'json' });
  } finally {
    await directus.setToken(null);
  }
}

export async function updateCurrentUser({ name, mobile }) {
  const { first_name, last_name } = splitName(name);
  const payload = {
    first_name,
    last_name: last_name || null,
    description: mobile ? `Mobile: ${mobile}` : null,
  };

  await directus.request(updateMe(payload));
  return directus.request(readMe({ fields: USER_FIELDS }));
}

export async function updateMonthlyIncome(monthlyIncome) {
  await directus.request(updateMe({ monthly_income: Number(monthlyIncome) || 0 }));
  return directus.request(readMe({ fields: USER_FIELDS }));
}

export async function updateProfileImage(file) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('title', file.name.replace(/\.[^/.]+$/, '') || 'Profile image');

  const uploaded = await directus.request(uploadFiles(formData, { fields: ['id'] }));
  const uploadedFile = Array.isArray(uploaded) ? uploaded[0] : uploaded;

  await directus.request(updateMe({ avatar: uploadedFile.id }));
  return directus.request(readMe({ fields: USER_FIELDS }));
}

export async function registerAndLoginUser({ name, mobile, email, password }) {
  const { first_name, last_name } = splitName(name);
  const profile = {
    first_name,
  };

  if (last_name) {
    profile.last_name = last_name;
  }

  await directus.request(
    registerUser(email, password, profile)
  );

  await directus.login({ email, password }, { mode: 'json' });

  if (mobile) {
    try {
      await directus.request(updateMe({ description: `Mobile: ${mobile}` }));
    } catch {
      // Mobile is helpful, but should not block account creation or login.
    }
  }

  return directus.request(readMe({ fields: USER_FIELDS }));
}
