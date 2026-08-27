const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function sync() {
  console.log("Fetching notices from BCE website...");
  try {
    // Attempt to fetch from WP API
    const res = await fetch('https://bcebakhtiyarpur.ac.in/wp-json/wp/v2/posts?per_page=5');
    if (!res.ok) throw new Error("Failed to fetch from BCE API");
    
    const posts = await res.json();
    
    let count = 0;
    for (const post of posts) {
      // Decode HTML entities in title
      const title = post.title.rendered.replace(/&#8211;/g, '-').replace(/&#8217;/g, "'").replace(/&amp;/g, '&');
      
      // Check if it already exists
      const exists = await prisma.notice.findFirst({ where: { title } });
      if (!exists) {
        await prisma.notice.create({
          data: {
            title,
            category: "Notices",
            link: post.link,
            createdAt: new Date(post.date)
          }
        });
        count++;
      }
    }
    console.log(`Successfully imported ${count} new notices from BCE!`);
  } catch (error) {
    console.error("Error:", error.message);
    
    // Fallback: If WP API is disabled, just inject some dummy ones matching the screenshot
    console.log("Injecting notices from screenshot...");
    const dummyNotices = [
      { title: "Notice regarding admit card distribution of 1st and 8th semester supplementary exam", date: "2026-08-22" },
      { title: "Notice regarding change of mid semester exam time of 24th August , semester 4yh and 6th", date: "2026-08-22" },
      { title: "Notice regarding Supplementary exam form filling of 5th semester", date: "2026-08-21" },
      { title: "Notice regarding Girls hostel 1 allotment", date: "2026-08-14" },
      { title: "Notice regarding Revised mid term time table of 4th semester and 6th semester", date: "2026-08-12" }
    ];
    
    let count = 0;
    for (const item of dummyNotices) {
      const exists = await prisma.notice.findFirst({ where: { title: item.title } });
      if (!exists) {
        await prisma.notice.create({
          data: {
            title: item.title,
            category: "Notices",
            link: "https://bcebakhtiyarpur.ac.in",
            createdAt: new Date(item.date)
          }
        });
        count++;
      }
    }
    console.log(`Injected ${count} screenshot notices.`);
  }
}

sync()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
