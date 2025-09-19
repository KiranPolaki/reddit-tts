export interface RedditStory {
  id: string;
  title: string;
  selftext: string;
  url: string;
  score: number;
  subreddit: string;
  author: string;
  created_utc: number;
}

export interface TTSRequest {
  text: string;
}

export interface TTSResponse {
  ssml: string;
  voice: string;
  text: string;
}
