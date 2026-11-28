<?php

namespace App\Support;

use Symfony\Component\HtmlSanitizer\HtmlSanitizer as SymfonyHtmlSanitizer;
use Symfony\Component\HtmlSanitizer\HtmlSanitizerAction;
use Symfony\Component\HtmlSanitizer\HtmlSanitizerConfig;

/**
 * Bereinigt HTML aus dem Rich-Text-Editor (Tiptap) und aus externen Quellen (MiData).
 * Die Allowlist entspricht dem, was der Editor erzeugen kann. Skripte, Event-Handler,
 * iframes und javascript:-Links werden entfernt.
 */
class HtmlSanitizer
{
    private static ?SymfonyHtmlSanitizer $sanitizer = null;

    public static function clean(?string $html): ?string
    {
        if ($html === null || $html === '') {
            return $html;
        }

        return self::sanitizer()->sanitize($html);
    }

    private static function sanitizer(): SymfonyHtmlSanitizer
    {
        if (self::$sanitizer) {
            return self::$sanitizer;
        }

        $common = ['class', 'style'];
        $config = (new HtmlSanitizerConfig)
            // Unbekannte Tags entfernen, Text darin aber behalten.
            ->defaultAction(HtmlSanitizerAction::Block)
            ->withMaxInputLength(-1)
            ->allowLinkSchemes(['http', 'https', 'mailto', 'tel'])
            ->allowRelativeLinks()
            ->allowMediaSchemes(['http', 'https', 'data'])
            ->allowRelativeMedias();

        foreach ([
            'p', 'br', 'hr', 'span', 'div',
            'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'mark', 'sub', 'sup', 'small',
            'code', 'pre', 'blockquote',
            'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
            'ul', 'ol', 'li',
            'table', 'thead', 'tbody', 'tfoot', 'tr', 'colgroup', 'caption',
        ] as $element) {
            $config = $config->allowElement($element, $common);
        }

        $config = $config
            ->allowElement('ol', [...$common, 'start', 'type'])
            ->allowElement('col', [...$common, 'span', 'width'])
            ->allowElement('td', [...$common, 'colspan', 'rowspan', 'colwidth'])
            ->allowElement('th', [...$common, 'colspan', 'rowspan', 'colwidth', 'scope'])
            ->allowElement('a', [...$common, 'href', 'target', 'rel', 'title'])
            ->allowElement('img', [...$common, 'src', 'alt', 'title', 'width', 'height']);

        // Diese Elemente samt Inhalt verwerfen.
        foreach (['script', 'style', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'svg', 'math', 'noscript', 'template', 'form', 'textarea', 'select', 'button', 'input', 'link', 'meta', 'base'] as $element) {
            $config = $config->dropElement($element);
        }

        return self::$sanitizer = new SymfonyHtmlSanitizer($config);
    }
}
