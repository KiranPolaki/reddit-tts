import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

interface RedditPost {
  data: {
    id: string;
    title: string;
    selftext: string;
    url: string;
    score: number;
    subreddit: string;
    author: string;
    created_utc: number;
  };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = searchParams.get("limit") || "10";

    const response = await axios.get(
      `https://www.reddit.com/r/all/top/.json?limit=${limit}`,
      {
        headers: {
          "User-Agent": process.env.REDDIT_USER_AGENT || "RedditTTSApp/1.0",
        },
      }
    );

    const stories = response.data.data.children.map((post: RedditPost) => ({
      id: post.data.id,
      title: post.data.title,
      selftext: post.data.selftext,
      url: post.data.url,
      score: post.data.score,
      subreddit: post.data.subreddit,
      author: post.data.author,
      created_utc: post.data.created_utc,
    }));

    return NextResponse.json({ stories });
  } catch (error) {
    console.error("Reddit API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch Reddit stories" },
      { status: 500 }
    );
  }
}
