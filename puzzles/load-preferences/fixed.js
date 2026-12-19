const DEFAULTS = { theme: 'system', pageSize: 25, language: 'en' };

export async function loadPreferences(userId) {
  try {
    const response = await fetch(`/api/users/${userId}/preferences`);

    if (response.status === 404) return { ...DEFAULTS };
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    return await response.json();
  } catch (error) {
    console.warn('Using default preferences:', error.message);
    return { ...DEFAULTS };
  }
}
