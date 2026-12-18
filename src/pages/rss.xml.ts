import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';

export async function GET(context: APIContext) {
  const articles = await getCollection('articles');
  const sorted = articles.sort((a, b) => a.data.order - b.data.order);

  return rss({
    title: '影梯指南 - 梯子推荐与机场选购知识库',
    description: '影梯指南整理机场套餐价格、线路类型、流量额度与客户端使用方法，提供梯子推荐、品牌评测与故障排查指南。',
    site: context.site ?? 'https://shadowguide.click',
    items: sorted.map((post) => ({
      title: post.data.title,
      pubDate: new Date(post.data.pubDate),
      description: post.data.description,
      link: `/articles/${post.slug}/`,
    })),
    customData: '<language>zh-cn</language>',
  });
}
