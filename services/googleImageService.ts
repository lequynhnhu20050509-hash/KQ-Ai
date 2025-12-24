export const searchGoogleImages = async (query: string): Promise<string> => {
  // Simulate API delay for UX
  await new Promise(resolve => setTimeout(resolve, 800));

  const encodedQuery = encodeURIComponent(query);
  const searchUrl = `https://www.google.com/search?tbm=isch&q=${encodedQuery}`;
  
  // Use Bing's thumbnail proxy to display images without an API key
  // Using different sharding subdomains and query variations to simulate a gallery
  const img1 = `https://tse1.mm.bing.net/th?q=${encodedQuery}&w=300&h=300&c=7&rs=1&p=0`;
  const img2 = `https://tse2.mm.bing.net/th?q=${encodedQuery}%20detail&w=300&h=300&c=7&rs=1&p=0`;
  const img3 = `https://tse3.mm.bing.net/th?q=${encodedQuery}%20illustration&w=300&h=300&c=7&rs=1&p=0`;
  const img4 = `https://tse4.mm.bing.net/th?q=${encodedQuery}%20wallpaper&w=300&h=300&c=7&rs=1&p=0`;

  // Create a visually appealing Markdown/HTML response
  return `### 🖼️ Kết quả tìm kiếm: **${query}**

Dưới đây là một số hình ảnh minh họa nhanh:

<div class="grid grid-cols-2 gap-2 my-4">
  <img src="${img1}" class="w-full h-32 object-cover rounded-lg shadow-sm hover:scale-105 transition-transform cursor-pointer bg-gray-200" onclick="window.open('${img1}', '_blank')" loading="lazy" />
  <img src="${img2}" class="w-full h-32 object-cover rounded-lg shadow-sm hover:scale-105 transition-transform cursor-pointer bg-gray-200" onclick="window.open('${img2}', '_blank')" loading="lazy" />
  <img src="${img3}" class="w-full h-32 object-cover rounded-lg shadow-sm hover:scale-105 transition-transform cursor-pointer bg-gray-200" onclick="window.open('${img3}', '_blank')" loading="lazy" />
  <img src="${img4}" class="w-full h-32 object-cover rounded-lg shadow-sm hover:scale-105 transition-transform cursor-pointer bg-gray-200" onclick="window.open('${img4}', '_blank')" loading="lazy" />
</div>

<div class="my-4 p-4 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 flex items-center gap-4 hover:shadow-md transition-shadow cursor-pointer" onclick="window.open('${searchUrl}', '_blank')">
  <div class="bg-blue-100 dark:bg-blue-900/30 p-3 rounded-full text-blue-600 dark:text-blue-400">
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
  </div>
  <div class="flex-1">
    <a href="${searchUrl}" target="_blank" rel="noopener noreferrer" class="text-blue-600 dark:text-blue-400 font-bold hover:underline text-lg stretched-link">
      Xem thêm trên Google Images
    </a>
    <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">Bấm để mở kho ảnh đầy đủ</p>
  </div>
  <div class="text-gray-400">
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
  </div>
</div>`;
};