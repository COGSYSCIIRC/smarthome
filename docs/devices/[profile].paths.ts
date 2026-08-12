import { readProfiles, readSite } from '../.vitepress/data/read-inventory';

export default {
  paths() {
    const profiles = readProfiles();
    const site = readSite();

    return profiles.map((profile) => {
      const roles = site.roles.filter((r) => r.profile === profile.id);
      return {
        params: {
          profile: profile.id,
          name: profile.name,
          category: profile.category,
          models: profile.expected_models.join(', '),
          roleCount: roles.length,
        },
      };
    });
  },
};
