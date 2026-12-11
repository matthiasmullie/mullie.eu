# Show a link that directly follows a heading (e.g. "PHP Docs") on the same
# line as that heading.
#
# Markdown convention: a paragraph with only a link, right after a heading:
#
#     # Back references
#     [PHP Docs](https://www.php.net/...)
#
# The heading and the paragraph get classes that the CSS uses to put them on one
# line. A paragraph that also has other text is not changed.
module HeadingLinks
  LINK_AFTER_HEADING = %r{
    (<h([1-6]))
    (\ id="[^"]*">(?:(?!</h\2>).)*</h\2>)
    (\s*)
    <p>(<a\s[^>]*>(?:(?!</a>).)*</a>)</p>
  }xm

  def self.mark(html)
    html.gsub(LINK_AFTER_HEADING) do
      match = Regexp.last_match
      %(#{match[1]} class="has-heading-link"#{match[3]}#{match[4]}<p class="heading-link">#{match[5]}</p>)
    end
  end
end

Jekyll::Hooks.register :posts, :post_convert do |post|
  post.content = HeadingLinks.mark(post.content)
end
