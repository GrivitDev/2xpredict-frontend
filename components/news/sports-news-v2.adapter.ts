import type { SportsNewsArticle } from '@/types/sports-v2';
import type { FootballNewsFeedItem } from '@/types/sports';

/**
 * Keeps the existing newsroom card model while sourcing article data from the
 * normalized Sports v2 news contract.
 *
 * The API may omit optional arrays on individual articles, so every array is
 * normalized before it is accessed.
 */
export function toFootballNewsFeedItem(
  article: SportsNewsArticle,
): FootballNewsFeedItem {
  const competitionIds = Array.isArray(article.competitionIds)
    ? article.competitionIds
    : [];
  const teamIds = Array.isArray(article.teamIds) ? article.teamIds : [];
  const images = Array.isArray(article.images) ? article.images : [];
  const categories = Array.isArray(article.categories)
    ? article.categories
    : [];

  const canonicalUrl = article.canonicalUrl ?? article.mobileUrl ?? undefined;
  const publishedAt =
    article.publishedAt ?? article.lastModifiedAt ?? article.createdAt;

  return {
    kind: 'NEWS',
    eventId: article.id,
    leagueId: article.competitionId ?? competitionIds[0] ?? '',
    fixtureDate: publishedAt,
    homeTeamId: teamIds[0],
    awayTeamId: teamIds[1],
    publishedAt,
    payload: {
      headline: article.headline,
      description: article.description,
      story: article.description,
      published: publishedAt,
      byline: article.byline,
      source: article.byline,
      images,
      imageUrl: images[0]?.url,
      url: canonicalUrl,
      link: canonicalUrl,
      links: canonicalUrl ? { web: { href: canonicalUrl } } : undefined,
      categories,
      premium: article.premium,
      contentKey: article.contentKey,
      articleType: article.type,
    },
  };
}
