export type LinkItem = { label: string; url: string }
export type Profile = {
  id: number; slug: string; name: string; headline: string; bio: string; email: string;
  location: string; image_url: string; skills: string[]; links: LinkItem[];
  theme: string; accent: string; is_published: boolean; views: number
}
export type ProfilePayload = Omit<Profile, 'id'|'slug'|'is_published'|'views'>
