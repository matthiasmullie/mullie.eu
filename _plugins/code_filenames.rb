# Attach a filename to the code block that follows it.
#
# Markdown convention: a bold filename on its own line, right before a fenced
# code block:
#
#     **script.js**
#     ```js
#     ...
#     ```
#
# The bold paragraph becomes a filename bar that the CSS attaches to the top of
# the code block. Bold text that does not look like a filename (it has spaces,
# or no "." or "/") is not changed.
module CodeFilenames
  FILENAME_BEFORE_CODE = %r{
    <p><strong>([^<\s]*[./][^<\s]*)</strong></p>
    (\s*)
    (?=<div\ class="language-[\w-]+\ highlighter-rouge">)
  }x

  def self.label(html)
    html.gsub(FILENAME_BEFORE_CODE) do
      %(<p class="code-filename"><span>#{Regexp.last_match(1)}</span></p>#{Regexp.last_match(2)})
    end
  end
end

Jekyll::Hooks.register :posts, :post_convert do |post|
  post.content = CodeFilenames.label(post.content)
end
