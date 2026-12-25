'use client';

import { useEffect, useRef } from 'react';
import { html, mount } from './storyworld/mount.js';
import './storyworld/storyworld.css';

/**
 * React, Next.js, Remix, Gatsby. The words are rendered on the server; three.js is fetched in the browser only.
 *   <StoryWorld story={story} />
 * Keep `story` outside the component (import it from story.js), so it is the same object on every render. If it holds
 * functions (build, step, onPress), import it inside a client component: functions cannot cross from a server component.
 */
export function StoryWorld({ story, base, as: Tag = story.embedded ? 'section' : 'main', ...rest }) {
  const root = useRef(null);
  useEffect(() => {
    const world = mount(root.current, story, { base: base ?? document.baseURI });
    return () => world.dispose();
  }, [story, base]);
  return <Tag ref={root} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html(story) }} {...rest} />;
}
