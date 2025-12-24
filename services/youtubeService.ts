
export const searchYoutube = async (query: string): Promise<string> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000));

  const encodedQuery = encodeURIComponent(query);
  const searchLink = `https://www.youtube.com/results?search_query=${encodedQuery}`;

  // Fake Youtube Data based on query for demo purposes
  // In a real app, this would call the YouTube Data API
  const mockVideos = [
    {
      id: 'v1',
      title: `Bài giảng: ${query} - Phần 1`,
      channel: 'Học Trực Tuyến',
      views: '125K',
      thumb: `https://tse1.mm.bing.net/th?q=${query}+youtube+thumbnail&w=320&h=180&c=7&rs=1&p=0`
    },
    {
      id: 'v2',
      title: `Hướng dẫn chi tiết: ${query}`,
      channel: 'Thầy Giáo AI',
      views: '89K',
      thumb: `https://tse2.mm.bing.net/th?q=${query}+lesson+thumbnail&w=320&h=180&c=7&rs=1&p=0`
    },
    {
      id: 'v3',
      title: `Ôn tập kiến thức: ${query}`,
      channel: 'Lớp Học Vui Vẻ',
      views: '200K',
      thumb: `https://tse3.mm.bing.net/th?q=${query}+tutorial+thumbnail&w=320&h=180&c=7&rs=1&p=0`
    }
  ];

  let videoGrid = `<div class="grid grid-cols-1 md:grid-cols-3 gap-4 my-4">`;
  
  mockVideos.forEach(v => {
      videoGrid += `
        <div class="bg-white dark:bg-gray-800 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all cursor-pointer border border-gray-100 dark:border-gray-700" onclick="window.open('https://www.youtube.com/results?search_query=${encodedQuery}', '_blank')">
           <div class="relative pb-[56.25%] bg-gray-200">
              <img src="${v.thumb}" class="absolute inset-0 w-full h-full object-cover" loading="lazy" />
              <div class="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 hover:opacity-100 transition-opacity">
                 <div class="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center text-white shadow-lg">▶</div>
              </div>
           </div>
           <div class="p-3">
              <h4 class="font-bold text-sm text-gray-800 dark:text-gray-100 line-clamp-2 mb-1">${v.title}</h4>
              <div class="flex items-center justify-between text-[10px] text-gray-500">
                 <span>${v.channel}</span>
                 <span>${v.views} views</span>
              </div>
           </div>
        </div>
      `;
  });
  videoGrid += `</div>`;

  return `### 📺 Kết quả tìm kiếm YouTube: **${query}**

${videoGrid}

<div class="flex justify-center mt-2">
  <a href="${searchLink}" target="_blank" class="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-full font-bold text-sm hover:bg-red-700 transition-colors shadow-md">
     Xem thêm trên YouTube
  </a>
</div>`;
};
